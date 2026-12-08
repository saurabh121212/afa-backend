// CMS Resources (Admin "Content Management" -> Resources) - PDF documents for the website's /resources page.
//
//   isActive true  -> on the website (once its PDF is uploaded)
//   isActive false -> hidden, only admins see it
// The admin saves the title and description first, then uploads the PDF (POST /admin/resources/:id/file),
// the same way banners get their image.
const path = require('path');
const fs = require('fs/promises');
const { Op } = require('sequelize');
const config = require('../config');
const { Resource } = require('../models');
const ApiError = require('../utils/ApiError');
const { getPagination, paginationMeta } = require('../utils/pagination');
const { fileMatchesKind, kindForMimeType, formatLabels } = require('../utils/fileTypes');
const { RESOURCE_FILE } = require('../config/cms');

const notFound = () => new ApiError(404, 'Resource not found', { code: 'RESOURCE_NOT_FOUND' });

// uploads/public/resources/x.pdf is served at /uploads/resources/x.pdf
const fileUrl = (p) => (p ? `/uploads/${String(p).replace(/^public\//, '')}` : null);

// ---------- output ----------

const toPublic = (r) => ({
  id: r.id,
  title: r.title,
  description: r.description,
  fileUrl: fileUrl(r.filePath),
  fileName: r.fileName,
  fileSize: r.fileSize,
  sortOrder: r.sortOrder,
  updatedAt: r.updatedAt,
});

const toAdmin = (r) => ({
  ...toPublic(r),
  isActive: r.isActive,
  hasFile: !!r.filePath,
  statusLabel: r.isActive ? 'Active' : 'Hidden',
  // Active but without a PDF is not shown yet
  visibleOnWebsite: r.isActive && !!r.filePath,
  createdAt: r.createdAt,
});

const searchWhere = (search) => {
  const like = `%${search}%`;
  return { [Op.or]: [{ title: { [Op.like]: like } }, { description: { [Op.like]: like } }] };
};

// ======================= ADMIN =======================

// GET /admin/resources/stats   (Total / Active / Hidden / No PDF cards)
async function stats() {
  const [total, active, noFile] = await Promise.all([
    Resource.count(),
    Resource.count({ where: { isActive: true } }),
    Resource.count({ where: { filePath: null } }),
  ]);
  return { totalResources: total, active, hidden: total - active, noFile };
}

// GET /admin/resources?isActive=&search=&page=&limit=   (hidden ones included)
async function list(query) {
  const pg = getPagination(query);
  const where = {};
  if (query.isActive !== undefined) where.isActive = query.isActive;
  if (query.search) Object.assign(where, searchWhere(query.search));
  const { rows, count } = await Resource.findAndCountAll({
    where,
    order: [['sortOrder', 'ASC'], ['id', 'DESC']],
    limit: pg.limit,
    offset: pg.offset,
  });
  return { items: rows.map(toAdmin), pagination: paginationMeta(pg, count) };
}

async function findOr404(id) {
  const resource = await Resource.findByPk(id);
  if (!resource) throw notFound();
  return resource;
}

// GET /admin/resources/:id
const getById = async (id) => toAdmin(await findOr404(id));

const FIELDS = ['title', 'description', 'isActive', 'sortOrder'];

function pickValues(data) {
  const values = {};
  FIELDS.forEach((f) => {
    if (data[f] !== undefined) values[f] = data[f];
  });
  return values;
}

// POST /admin/resources   { title, description, isActive?, sortOrder? }  (then upload the PDF)
async function create(data, adminId) {
  const resource = await Resource.create({ ...pickValues(data), createdBy: adminId, updatedBy: adminId });
  return toAdmin(resource);
}

// PUT /admin/resources/:id   (send only what changes)
async function update(id, data, adminId) {
  const resource = await findOr404(id);
  await resource.update({ ...pickValues(data), updatedBy: adminId });
  return toAdmin(resource);
}

// PATCH /admin/resources/:id/status   { isActive }
async function setStatus(id, { isActive }, adminId) {
  const resource = await findOr404(id);
  await resource.update({ isActive, updatedBy: adminId });
  return toAdmin(resource);
}

// POST /admin/resources/:id/file   (form-data "file", a PDF)
const uploadRoot = () => path.resolve(config.upload.dir);
const removeFile = (full) => fs.unlink(full).catch(() => {});

// Browsers send the file name as UTF-8 but multer reads it as latin1
function originalName(file) {
  const name = Buffer.from(String(file.originalname || ''), 'latin1').toString('utf8').trim();
  return (name || 'document.pdf').slice(0, 255);
}

async function setFile(id, file, adminId) {
  const resource = await Resource.findByPk(id);
  if (!resource) {
    await removeFile(file.path);
    throw notFound();
  }
  const kind = kindForMimeType(file.mimetype, RESOURCE_FILE.formats);
  if (!kind || !(await fileMatchesKind(file.path, kind))) {
    await removeFile(file.path);
    throw new ApiError(415, `This file is not a valid document. Allowed: ${formatLabels(RESOURCE_FILE.formats)}`, {
      code: 'INVALID_FILE_CONTENT',
    });
  }
  const oldPath = resource.filePath;
  const relative = path.relative(uploadRoot(), file.path).split(path.sep).join('/');
  await resource.update({ filePath: relative, fileName: originalName(file), fileSize: file.size, updatedBy: adminId });
  // The replaced PDF is no longer used
  if (oldPath && oldPath !== relative) {
    const full = path.resolve(uploadRoot(), oldPath);
    if (full.startsWith(uploadRoot() + path.sep)) await removeFile(full);
  }
  return toAdmin(resource);
}

// DELETE /admin/resources/:id   (soft delete; the PDF file is kept)
async function remove(id) {
  const resource = await findOr404(id);
  await resource.destroy();
  return { id: resource.id, title: resource.title };
}

// ======================= PUBLIC =======================

// GET /resources?search=&page=&limit=   -> active resources with a PDF, in display order
async function listPublic(query = {}) {
  const pg = getPagination(query);
  const where = { isActive: true, filePath: { [Op.ne]: null } };
  if (query.search) Object.assign(where, searchWhere(query.search));
  const { rows, count } = await Resource.findAndCountAll({
    where,
    order: [['sortOrder', 'ASC'], ['id', 'DESC']],
    limit: pg.limit,
    offset: pg.offset,
  });
  return { items: rows.map(toPublic), pagination: paginationMeta(pg, count) };
}

module.exports = { stats, list, getById, create, update, setStatus, setFile, remove, listPublic };
