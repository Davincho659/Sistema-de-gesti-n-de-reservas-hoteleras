const router = require('express').Router();
const ctrl = require('../capa-logica/controladores/AuthController');
const { requireAuth } = require('../capa-logica/middlewares/auth.middleware');

router.post('/registro', (req, res) => ctrl.registrar(req, res));
router.post('/login',    (req, res) => ctrl.login(req, res));
router.post('/logout',   (req, res) => ctrl.logout(req, res));
router.get ('/me',       requireAuth, (req, res) => ctrl.me(req, res));

module.exports = router;
