import React from 'react';
import { useAuth } from '../context/AuthContext';
import { useChat } from '../context/ChatContext';
export default function MessageBubble({message,onReply}) {
 const {user}=useAuth();const {editMessage,deleteMessage,reactMessage,pinMessage}=useChat();
 const mine=String(message.sender?._id)===String(user?._id);
 const edit=async()=>{const next=prompt('Edit message',message.content);if(next?.trim()&&next!==message.content)try{await editMessage(message._id,next)}catch(e){alert(e.response?.data?.message||'Edit failed')}};
 const remove=async()=>{if(confirm('Delete this message?'))try{await deleteMessage(message._id)}catch(e){alert(e.response?.data?.message||'Delete failed')}};
 const react=async emoji=>{try{await reactMessage(message._id,emoji)}catch(e){alert(e.response?.data?.message||'Reaction failed')}};
 const pin=async()=>{try{await pinMessage(message._id)}catch(e){alert(e.response?.data?.message||'Pin failed')}};
 return <div className={`message-row ${mine?'mine':''}`}><div className={`bubble ${mine?'sent':'received'}`}>
 {!mine&&<small className="sender-name">{message.sender?.name}</small>}
 {message.replyTo&&<div className="reply-preview">↪ {message.replyTo.sender?.name}: {message.replyTo.content}</div>}
 <div>{message.content}</div>{message.imageData&&<img className="shared-image" src={message.imageData} alt="Shared image" loading="lazy"/>}
 {message.reactions?.length>0&&<div className="reactions">{message.reactions.map((r,i)=><span key={i}>{r.emoji}</span>)}</div>}
 <div className="message-meta">{message.edited?'edited · ':''}{message.pinned?'📌 · ':''}{new Date(message.createdAt).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}{mine&&<span className="read-mark">{message.readBy?.length>1?' ✓✓':' ✓'}</span>}</div>
 <div className="message-actions"><button onClick={()=>onReply?.(message)}>↩ Reply</button><button onClick={()=>react('❤️')}>❤️</button><button onClick={()=>react('👍')}>👍</button><button onClick={pin}>{message.pinned?'Unpin':'Pin'}</button>{mine&&<><button onClick={edit}>Edit</button><button onClick={remove}>Delete</button></>}</div>
 </div></div>;
}
