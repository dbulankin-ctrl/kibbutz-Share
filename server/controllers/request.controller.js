const Request = require('../models/Request');
const Item = require('../models/Item');

exports.createRequest = async (req, res) => {
  try {
    const { itemId, startDate, endDate } = req.body;
    const item = await Item.findById(itemId);
    if (!item || item.status !== 'available') {
      return res.status(400).json({ message: 'Вещь недоступна' });
    }

    const request = await Request.create({
      user: req.user.id,
      item: itemId,
      startDate,
      endDate
    });
    res.status(201).json(request);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getMyRequests = async (req, res) => {
  try {
    const requests = await Request.find({ user: req.user.id }).populate('item').sort({ createdAt: -1 });
    res.json(requests);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getAllRequests = async (req, res) => {
  try {
    const requests = await Request.find().populate('user', 'name email').populate('item').sort({ createdAt: -1 });
    res.json(requests);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.updateStatus = async (req, res) => {
  try {
    const { status, isBroken } = req.body;
    const request = await Request.findById(req.params.id);
    if (!request) return res.status(404).json({ message: 'הבקשה לא נמצאה' });

    request.status = status;
    await request.save();

    if (status === 'approved') {
      await Item.findByIdAndUpdate(request.item, { status: 'borrowed' });
    } else if (status === 'returned') {
      // Если вернули сломанным — ставим статус 'maintenance', иначе 'available'
      const nextItemStatus = isBroken ? 'maintenance' : 'available';
      await Item.findByIdAndUpdate(request.item, { status: nextItemStatus });
    } else if (status === 'rejected') {
      await Item.findByIdAndUpdate(request.item, { status: 'available' });
    }

    res.json(request);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};