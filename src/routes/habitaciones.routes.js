const router = require('express').Router();
const ctrl = require('../capa-logica/controladores/HabitacionController');
const { requireAuth, requireAdmin } = require('../capa-logica/middlewares/auth.middleware');

router.get('/',                  (req, res) => ctrl.listar(req, res));
router.get('/:id',               (req, res) => ctrl.detalle(req, res));
router.get('/:id/ocupadas',      (req, res) => ctrl.fechasOcupadas(req, res));

// ---- Solo admin ----
router.post  ('/',     requireAuth, requireAdmin, (req, res) => ctrl.crear(req, res));
router.put   ('/:id',  requireAuth, requireAdmin, (req, res) => ctrl.actualizar(req, res));
router.delete('/:id',  requireAuth, requireAdmin, (req, res) => ctrl.eliminar(req, res));

module.exports = router;
