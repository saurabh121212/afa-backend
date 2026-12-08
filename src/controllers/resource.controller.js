// CMS Resources endpoints (admin and public). Input is already validated (req.validated).
const asyncHandler = require('../utils/asyncHandler');
const resourceService = require('../services/resource.service');

const adminId = (req) => req.admin.id;

// ======================= ADMIN =======================
const stats = asyncHandler(async (req, res) => res.json({ success: true, data: await resourceService.stats() }));
const list = asyncHandler(async (req, res) => res.json({ success: true, data: await resourceService.list(req.validated) }));
const get = asyncHandler(async (req, res) => res.json({ success: true, data: await resourceService.getById(req.validated.id) }));

const create = asyncHandler(async (req, res) => {
  const data = await resourceService.create(req.validated, adminId(req));
  res.status(201).json({ success: true, message: 'Resource saved. Now upload its PDF.', data });
});

const update = asyncHandler(async (req, res) => {
  const data = await resourceService.update(req.validated.id, req.validated, adminId(req));
  res.json({ success: true, message: 'Resource updated', data });
});

const file = asyncHandler(async (req, res) => {
  const data = await resourceService.setFile(req.validated.id, req.file, adminId(req));
  res.json({ success: true, message: 'PDF uploaded', data });
});

const status = asyncHandler(async (req, res) => {
  const data = await resourceService.setStatus(req.validated.id, req.validated, adminId(req));
  res.json({ success: true, message: data.isActive ? 'Resource is on the website' : 'Resource hidden from the website', data });
});

const remove = asyncHandler(async (req, res) => {
  const data = await resourceService.remove(req.validated.id);
  res.json({ success: true, message: `Resource "${data.title}" deleted`, data });
});

// ======================= PUBLIC =======================
const publicList = asyncHandler(async (req, res) => res.json({ success: true, data: await resourceService.listPublic(req.validated) }));

module.exports = { stats, list, get, create, update, file, status, remove, publicList };
