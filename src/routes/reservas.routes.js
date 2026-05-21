const router = require('express').Router();
const ctrl = require('../capa-logica/controladores/ReservaController');
const { requireAuth, requireAdmin } = require('../capa-logica/middlewares/auth.middleware');

router.get ('/catalogos',      (req, res) => ctrl.catalogos(req, res));
router.post('/cotizar',        requireAuth, (req, res) => ctrl.cotizar(req, res));
router.post('/',               requireAuth, (req, res) => ctrl.crear(req, res));
router.get ('/mias',           requireAuth, (req, res) => ctrl.misReservas(req, res));
router.post('/:id/cancelar',   requireAuth, (req, res) => ctrl.cancelar(req, res));

// ---- ADMIN ----
router.get ('/admin/todas',        requireAuth, requireAdmin, (req, res) => ctrl.listarTodas(req, res));
router.get ('/admin/estadisticas', requireAuth, requireAdmin, (req, res) => ctrl.estadisticas(req, res));
router.put ('/admin/:id/estado',   requireAuth, requireAdmin, (req, res) => ctrl.cambiarEstado(req, res));

module.exports = router;
