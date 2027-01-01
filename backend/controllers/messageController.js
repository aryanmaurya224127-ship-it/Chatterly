import mongoose from 'mongoose';
import Chat from '../models/Chat.js';
import Message from '../models/Message.js';
const validId = (id) => mongoose.isValidObjectId(id);
const populateMessage = (q) => q.populate('sender', 'name email avatar').populate('readBy', 'name').populate('deliveredTo', 'name').populate({path:'replyTo', select:'content sender createdAt', populate:{path:'sender',select:'name'}}).populate('reactions.user','name');

export async function getMessages(req, res) {
 try {
  const { chatId } = req.params; if(!validId(chatId)) return res.status(400).json({message:'Invalid chat ID'});
  const chat=await Chat.findOne({_id:chatId,users:req.user._id}); if(!chat) return res.status(404).json({message:'Chat not found'});
  const limit=Math.min(Math.max(parseInt(req.query.limit)||50,1),100);
  const filter={chat:chat._id}; if(req.query.before && validId(req.query.before)) filter._id={$lt:req.query.before};
  if(req.query.search?.trim()) filter.content={$regex:req.query.search.trim().replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),$options:'i'};
  await Message.updateMany({chat:chat._id,sender:{$ne:req.user._id},readBy:{$ne:req.user._id}},{$addToSet:{readBy:req.user._id}});
  await Message.updateMany({chat:chat._id,sender:{$ne:req.user._id},deliveredTo:{$ne:req.user._id}},{$addToSet:{deliveredTo:req.user._id}});
  const rows=await populateMessage(Message.find(filter).sort({createdAt:-1}).limit(limit));
  res.json(rows.reverse());
 } catch(e){res.status(500).json({message:'Could not load messages'});}
}
export async function sendMessage(req,res){
 try{
  const {content,chatId,replyTo,expiryDays,imageData}=req.body;
  if((!content?.trim()&&!imageData)||!chatId) return res.status(400).json({message:'Message content/image and chatId are required'});
  if(imageData && (!(imageData.startsWith('data:image/jpeg;base64,') || imageData.startsWith('data:image/png;base64,') || imageData.startsWith('data:image/webp;base64,')) || imageData.length>350000)) return res.status(400).json({message:'Image must be JPEG, PNG or WebP and under 250KB compressed'});
  if(!validId(chatId)|| (replyTo&&!validId(replyTo))) return res.status(400).json({message:'Invalid ID'});
  if(content && content.length>5000) return res.status(400).json({message:'Message is too long'});
  const chat=await Chat.findOne({_id:chatId,users:req.user._id}); if(!chat) return res.status(404).json({message:'Chat not found'});
  let reply=null;if(replyTo){reply=await Message.findOne({_id:replyTo,chat:chatId});if(!reply)return res.status(400).json({message:'Reply message not found'});}
  const days=[1,7,30].includes(Number(expiryDays))?Number(expiryDays):null;
  let message=await Message.create({sender:req.user._id,content:content?.trim()||'📷 Image',imageData:imageData||null,chat:chatId,readBy:[req.user._id],deliveredTo:[req.user._id],replyTo:reply?reply._id:null,expiresAt:days?new Date(Date.now()+days*86400000):null});
  message=await populateMessage(Message.findById(message._id));
  chat.latestMessage=message._id; await chat.save();res.status(201).json(message);
 }catch(e){res.status(500).json({message:'Could not send message'});}
}
export async function updateMessage(req,res){
 const {messageId}=req.params; if(!validId(messageId))return res.status(400).json({message:'Invalid message ID'});
 const message=await Message.findOne({_id:messageId,sender:req.user._id});
 if(!message)return res.status(404).json({message:'Message not found or not yours'});
 if(message.readBy.some(id=>String(id)!==String(req.user._id))) return res.status(403).json({message:'Message cannot be edited after it has been seen'});
 if(!req.body.content?.trim()||req.body.content.length>5000)return res.status(400).json({message:'Content must be 1–5000 characters'});
 message.content=req.body.content.trim();message.edited=true;await message.save();res.json(await populateMessage(Message.findById(message._id)));
}
export async function deleteMessage(req,res){
 const message=await Message.findOne({_id:req.params.messageId,sender:req.user._id});
 if(!message)return res.status(404).json({message:'Message not found or not yours'});
 await message.deleteOne();res.json({success:true,messageId:req.params.messageId,chatId:String(message.chat)});
}
export async function reactMessage(req,res){
 const {emoji}=req.body;if(!emoji||emoji.length>12)return res.status(400).json({message:'Invalid emoji'});
 const msg=await Message.findById(req.params.messageId);if(!msg)return res.status(404).json({message:'Message not found'});
 const chat=await Chat.findOne({_id:msg.chat,users:req.user._id});if(!chat)return res.status(403).json({message:'Not a chat member'});
 msg.reactions=msg.reactions.filter(r=>String(r.user)!==String(req.user._id));msg.reactions.push({user:req.user._id,emoji});await msg.save();
 res.json(await populateMessage(Message.findById(msg._id)));
}
export async function pinMessage(req,res){
 const msg=await Message.findById(req.params.messageId);if(!msg)return res.status(404).json({message:'Message not found'});
 if(!await Chat.findOne({_id:msg.chat,users:req.user._id}))return res.status(403).json({message:'Not a chat member'});
 msg.pinned=!msg.pinned;await msg.save();res.json({pinned:msg.pinned,messageId:String(msg._id)});
}
