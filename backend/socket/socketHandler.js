import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Chat from '../models/Chat.js';
import Message from '../models/Message.js';
export default function socketHandler(io) {
 io.use(async(socket,next)=>{try{const token=socket.handshake.auth?.token;if(!token)return next(new Error('Authentication required'));const decoded=jwt.verify(token,process.env.JWT_SECRET);socket.user=await User.findById(decoded.id).select('_id name');if(!socket.user)return next(new Error('User not found'));next();}catch{next(new Error('Invalid socket token'));}});
 io.on('connection',async socket=>{
  const userId=String(socket.user._id);socket.join(userId);await User.findByIdAndUpdate(userId,{isOnline:true});socket.emit('connected');socket.broadcast.emit('user_online',{userId});
  socket.on('setup',()=>socket.emit('connected'));
  socket.on('join_chat',async roomId=>{if(await Chat.exists({_id:roomId,users:socket.user._id}))socket.join(String(roomId));});
  socket.on('leave_chat',roomId=>socket.leave(String(roomId)));
  const memberRoom=async roomId=>!!(roomId&&await Chat.exists({_id:roomId,users:socket.user._id}));
  socket.on('typing',async({roomId}={})=>{if(await memberRoom(roomId))socket.to(String(roomId)).emit('typing',{roomId,userId,name:socket.user.name});});
  socket.on('stop_typing',async({roomId}={})=>{if(await memberRoom(roomId))socket.to(String(roomId)).emit('stop_typing',{roomId,userId});});
  // Clients cannot inject arbitrary messages into rooms: only broadcast database-persisted messages.
  socket.on('new_message',async payload=>{const id=payload?._id;if(!id)return;const msg=await Message.findById(id).populate('sender','name email avatar');if(!msg||String(msg.sender._id)!==userId)return;const chat=await Chat.findOne({_id:msg.chat,users:socket.user._id});if(!chat)return;const full=await Message.findById(id).populate('sender','name email avatar').populate('readBy','name').populate('reactions.user','name');socket.to(String(msg.chat)).emit('message_received',full);for(const member of chat.users)if(String(member)!==userId)socket.to(String(member)).emit('message_notification',full);});
  socket.on('message_read',async({chatId,messageId}={})=>{if(!await memberRoom(chatId))return;await Message.updateOne({_id:messageId,chat:chatId},{$addToSet:{readBy:socket.user._id}});socket.to(String(chatId)).emit('message_read',{chatId,messageId,userId});});
  socket.on('disconnect',async()=>{const sockets=await io.in(userId).fetchSockets();if(!sockets.length){await User.findByIdAndUpdate(userId,{isOnline:false});socket.broadcast.emit('user_offline',{userId});}});
 });
}
