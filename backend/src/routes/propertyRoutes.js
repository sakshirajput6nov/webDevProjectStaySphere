import express from 'express';
import { MOCK_PROPERTIES } from '../data/mockProperties.js';

const router = express.Router();
router.get('/', (req, res) => {
  res.json({ success: true, count: MOCK_PROPERTIES.length, data: MOCK_PROPERTIES });
});
router.get('/:id', (req, res) => {
  const p = MOCK_PROPERTIES.find(item => item.id === req.params.id || item._id === req.params.id);
  if (!p) return res.status(404).json({ success: false, message: 'Not found' });
  res.json({ success: true, data: p });
});
export default router;
