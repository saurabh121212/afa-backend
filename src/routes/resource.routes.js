// PUBLIC CMS Resources, mounted at /api/v1/resources. No login.
//
//   GET /resources?search=&page=&limit=   active resources that have a PDF, in display order
//                                         (fileUrl is /uploads/resources/<file>.pdf on this server)
const express = require('express');
const controller = require('../controllers/resource.controller');
const rules = require('../validators/resource.validator');
const validate = require('../middlewares/validate');

const router = express.Router();

router.get('/', rules.publicList, validate, controller.publicList);

module.exports = router;
