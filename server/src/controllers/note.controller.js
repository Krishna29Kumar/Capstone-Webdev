import Note from '../models/Note.js';
import AppError from '../utils/AppError.js';

export async function list(req, res) {
  const page = Math.max(1, +req.query.page || 1);
  const limit = Math.min(50, Math.max(1, +req.query.limit || 12));
  const q = req.query.q?.trim();
  const filter = { user: req.user.id };

  if (q) {
    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = [
      { title: { $regex: escaped, $options: 'i' } },
      { content: { $regex: escaped, $options: 'i' } },
      { tags: { $regex: escaped, $options: 'i' } },
    ];
  }
  if (req.query.tag) {
    filter.tags = req.query.tag;
  }

  const [items, total] = await Promise.all([
    Note.find(filter)
      .sort({ isPinned: -1, updatedAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Note.countDocuments(filter),
  ]);

  res.json({
    success: true,
    items,
    total,
    page,
    pages: Math.ceil(total / limit) || 1,
  });
}

export async function create(req, res) {
  const item = await Note.create({ ...req.body, user: req.user.id });
  res.status(201).json({ success: true, item });
}

export async function get(req, res, next) {
  const item = await Note.findOne({ _id: req.params.id, user: req.user.id });
  if (!item) return next(new AppError('Note not found', 404, 'NOT_FOUND'));
  res.json({ success: true, item });
}

export async function update(req, res, next) {
  const body = {};
  for (const key of ['title', 'content', 'tags', 'isPinned']) {
    if (Object.hasOwn(req.body, key)) body[key] = req.body[key];
  }
  const item = await Note.findOneAndUpdate(
    { _id: req.params.id, user: req.user.id },
    body,
    { new: true, runValidators: true }
  );
  if (!item) return next(new AppError('Note not found', 404, 'NOT_FOUND'));
  res.json({ success: true, item });
}

export async function remove(req, res, next) {
  const item = await Note.findOneAndDelete({ _id: req.params.id, user: req.user.id });
  if (!item) return next(new AppError('Note not found', 404, 'NOT_FOUND'));
  res.json({ success: true });
}
