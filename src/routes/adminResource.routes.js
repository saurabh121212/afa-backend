// ADMIN CMS -> Resources (PDF documents), mounted at /api/v1/admin/resources. Admin JWT required.
//
//   GET    /admin/resources/stats         Total / Active / Hidden / No PDF cards
//   GET    /admin/resources               list (?isActive=true|false&search=&page=&limit=)
//   GET    /admin/resources/:id           one resource
//   POST   /admin/resources               create { title, description, isActive?, sortOrder? } (then upload the PDF)
//   PUT    /admin/resources/:id           edit (send only what changes)
//   POST   /admin/resources/:id/file      upload / replace the PDF (form-data "file", max 20MB)
//   PATCH  /admin/resources/:id/status    { isActive } show on / hide from the website
//   DELETE /admin/resources/:id           delete (soft)
const express = require('express');
const controller = require('../controllers/resource.controller');
const rules = require('../validators/resource.validator');
const validate = require('../middlewares/validate');
const uploadPublicImage = require('../middlewares/uploadPublicImage');
const { protectAdmin } = require('../middlewares/adminAuth');
const { RESOURCE_FILE } = require('../config/cms');

const uploadResourceFile = uploadPublicImage(RESOURCE_FILE);

const router = express.Router();
router.use(protectAdmin);

router.get('/stats', controller.stats);
router.get('/', rules.adminList, validate, controller.list);
router.post('/', rules.create, validate, controller.create);
router.get('/:id', rules.byId, validate, controller.get);
router.put('/:id', rules.update, validate, controller.update);
router.post('/:id/file', rules.byId, validate, uploadResourceFile, controller.file);
router.patch('/:id/status', rules.setStatus, validate, controller.status);
router.delete('/:id', rules.byId, validate, controller.remove);

module.exports = router;
