import { Router } from 'express';
import { getMessages, sendMessage, updateMessage, deleteMessage, reactMessage, pinMessage } from '../controllers/messageController.js';
import protect from '../middleware/authMiddleware.js';
const router=Router();router.use(protect);
router.get('/:chatId',getMessages);router.post('/',sendMessage);
router.patch('/:messageId',updateMessage);router.delete('/:messageId',deleteMessage);
router.post('/:messageId/reactions',reactMessage);router.post('/:messageId/pin',pinMessage);
export default router;
