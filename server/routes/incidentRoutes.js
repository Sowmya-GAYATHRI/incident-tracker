const express = require('express');
const { body, param } = require('express-validator');
const { protect, adminOnly } = require('../middleware/auth');
const c = require('../controllers/incidentController');

const router = express.Router();
router.use(protect);

const idRule = param('id').isMongoId().withMessage('Invalid incident id');
const severities = ['low', 'medium', 'high', 'critical'];
const statuses = ['open', 'investigating', 'resolved'];

router.get('/stats', c.getStats); // must stay above '/:id'

router.route('/')
  .get(c.getIncidents)
  .post(
    [
      body('title').trim().isLength({ min: 3, max: 100 }).withMessage('Title must be 3-100 characters'),
      body('description').trim().notEmpty().withMessage('Description is required'),
      body('severity').optional().isIn(severities).withMessage('Invalid severity'),
      body('assignee').optional({ nullable: true, checkFalsy: true }).isMongoId().withMessage('Invalid assignee id'),
    ],
    c.createIncident
  );

router.route('/:id')
  .get(c.getIncident)
  .put(
    [
      idRule,
      body('title').optional().trim().isLength({ min: 3, max: 100 }).withMessage('Title must be 3-100 characters'),
      body('severity').optional().isIn(severities).withMessage('Invalid severity'),
      body('assignee').optional({ nullable: true, checkFalsy: true }).isMongoId().withMessage('Invalid assignee id'),
    ],
    c.updateIncident
  )
  .delete(adminOnly, c.deleteIncident);

router.patch('/:id/status', [idRule, body('status').isIn(statuses).withMessage('Invalid status')], c.updateStatus);

router.post('/:id/comments', [idRule, body('text').trim().notEmpty().withMessage('Comment text is required')], c.addComment);

module.exports = router;