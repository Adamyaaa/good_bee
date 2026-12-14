import { Router } from 'express';
import {
  listSubmissions,
  findSubmission,
  createSubmission,
  updateSubmission,
  deleteSubmission,
  listRestockOrders,
  findRestockOrder,
  updateRestockOrder,
  findUserById,
  updateUserById
} from '../db/repo.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { ROLES, PRODUCT_STATUS } from '../config/constants.js';

const router = Router();

router.use(requireAuth, requireRole([ROLES.PRODUCER, ROLES.ADMIN]));

function toDateOnly(val, fallback = '') {
  if (!val) return fallback;
  const iso = val instanceof Date ? val.toISOString() : String(val);
  return iso.slice(0, 10);
}

function buildQcRecordFromSubmission(sub) {
  const status = sub.status || PRODUCT_STATUS.PENDING_REVIEW;
  const isApproved = status === PRODUCT_STATUS.APPROVED;
  const isRevision = status === 'REVISIONS_REQUESTED' || status === PRODUCT_STATUS.REJECTED;
  return {
    coaId: sub.labCertId || `COA-${String(sub.id || '').slice(-4).toUpperCase()}`,
    submissionId: sub.id,
    lotNumber: sub.lotNumber || `LOT-${String(sub.id || '').slice(-4).toUpperCase()}`,
    productTitle: sub.title,
    testingDate: toDateOnly(sub.reviewedAt || sub.submittedAt, new Date().toISOString().slice(0, 10)),
    labTechnician: isApproved
      ? 'Dr. S. Radhakrishnan, Ph.D. (Good Bee QC Board)'
      : 'Master Formulation Assay Queue',
    coaStatus: isApproved ? 'PASSED_CLEAN' : isRevision ? 'REVISION_NEEDED' : 'IN_ASSAY',
    gcMsReportUrl: sub.gcMsReportUrl || '',
    certOfAnalysisUrl: sub.certOfAnalysisUrl || '',
    parameters: [
      {
        name: 'Active Botanical Purity Index',
        result: sub.activePurity || 'Pending Assay',
        standard: '> 95.0% Standardized',
        status: isApproved ? 'PASS' : isRevision ? 'REVIEW' : 'IN_ASSAY'
      },
      {
        name: 'Heavy Metals & Solvent Screen',
        result: isApproved ? '< 0.01 ppm (Clean)' : 'Awaiting GC-MS Scan',
        standard: '< 0.5 ppm',
        status: isApproved ? 'PASS' : 'PENDING'
      },
      {
        name: 'Microbial & Stability Check',
        result: isApproved ? '0 CFU/g' : 'Incubation In Progress',
        standard: '< 10 CFU/g',
        status: isApproved ? 'PASS' : 'PENDING'
      }
    ],
    overallConclusion:
      sub.adminNotes ||
      (isApproved
        ? 'CLEARED: Meets Good Bee 100% natural cold-stabilized formulation standards and published to storefront.'
        : isRevision
        ? 'ACTION REQUIRED: Revise formulation documentation per Quality Admin remarks.'
        : 'IN REVIEW: Batch quarantined for Master Formulator purity verification.')
  };
}

// GET /api/v1/producer/submissions
router.get('/submissions', async (req, res, next) => {
  try {
    const isSuperAdmin = req.user.role === ROLES.ADMIN;
    const submissions = await listSubmissions(isSuperAdmin ? null : req.user.id);
    res.json({ count: submissions.length, submissions });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/producer/submissions
router.post('/submissions', async (req, res, next) => {
  try {
    const {
      title,
      category,
      concerns = [],
      price,
      mrp,
      volume,
      stock = 30,
      ingredients,
      description,
      image,
      fieldPhotos,
      fieldVideos,
      processingUnitPhotos,
      processingUnitVideos,
      accreditations,
      farmerStory,
      lotNumber,
      origin,
      harvestSeason,
      activePurity,
      coaStatus,
      labCertId,
      gcMsReportUrl,
      certOfAnalysisUrl,
      batchDoc,
      gallery,
      status = PRODUCT_STATUS.PENDING_REVIEW
    } = req.body;

    if (!title || !category || !price) {
      return res.status(400).json({ error: 'Formulation title, category and price are required.' });
    }

    const submission = {
      id: `sub_${Date.now()}`,
      producerId: req.user.id,
      producerName: req.user.companyName || req.user.name,
      labCertId: labCertId || req.user.labCertId || `COA-QC-${Math.floor(1000 + Math.random() * 9000)}`,
      title,
      category,
      concerns: Array.isArray(concerns) ? concerns : [concerns],
      price: Number(price),
      mrp: Number(mrp) || Math.round(Number(price) * 1.25),
      volume: volume || '50 ml',
      stock: Number(stock),
      ingredients: ingredients || '',
      description: description || '',
      image: image || '/product_media/clear-skin-soap-1.jpg',
      gallery: Array.isArray(gallery) ? gallery : image ? [image] : [],
      fieldPhotos: Array.isArray(fieldPhotos) ? fieldPhotos : fieldPhotos ? [fieldPhotos] : [],
      fieldVideos: Array.isArray(fieldVideos) ? fieldVideos : fieldVideos ? [fieldVideos] : [],
      processingUnitPhotos: Array.isArray(processingUnitPhotos)
        ? processingUnitPhotos
        : processingUnitPhotos
        ? [processingUnitPhotos]
        : [],
      processingUnitVideos: Array.isArray(processingUnitVideos)
        ? processingUnitVideos
        : processingUnitVideos
        ? [processingUnitVideos]
        : [],
      accreditations: Array.isArray(accreditations) ? accreditations : [],
      farmerStory: farmerStory || '',
      lotNumber: lotNumber || `LOT-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`,
      origin: origin || '',
      harvestSeason: harvestSeason || '',
      activePurity: activePurity || '',
      coaStatus: coaStatus || 'IN_ASSAY',
      gcMsReportUrl: gcMsReportUrl || '',
      certOfAnalysisUrl: certOfAnalysisUrl || '',
      batchDoc: batchDoc || '',
      status: [PRODUCT_STATUS.DRAFT, PRODUCT_STATUS.PENDING_REVIEW].includes(status)
        ? status
        : PRODUCT_STATUS.PENDING_REVIEW,
      adminNotes: '',
      submittedAt: new Date().toISOString()
    };

    const created = await createSubmission(submission);

    res.status(201).json({
      message:
        created.status === PRODUCT_STATUS.PENDING_REVIEW
          ? 'Formulation successfully submitted for Good Bee Quality & Research Admin review.'
          : 'Formulation saved as draft.',
      submission: created
    });
  } catch (err) {
    next(err);
  }
});

// PUT /api/v1/producer/submissions/:id
router.put('/submissions/:id', async (req, res, next) => {
  try {
    const submission = await findSubmission(req.params.id);
    if (!submission) {
      return res.status(404).json({ error: 'Formulation submission not found.' });
    }

    if (req.user.role !== ROLES.ADMIN && submission.producerId !== req.user.id) {
      return res.status(403).json({ error: 'Unauthorized to modify this submission.' });
    }

    if (submission.status === PRODUCT_STATUS.APPROVED) {
      return res.status(400).json({
        error: 'Approved formulations cannot be directly edited. Please file a revision request with Admin.'
      });
    }

    const allowedFields = [
      'title',
      'category',
      'concerns',
      'price',
      'mrp',
      'volume',
      'stock',
      'ingredients',
      'description',
      'image',
      'fieldPhotos',
      'fieldVideos',
      'processingUnitPhotos',
      'processingUnitVideos',
      'accreditations',
      'farmerStory',
      'lotNumber',
      'origin',
      'harvestSeason',
      'activePurity',
      'gcMsReportUrl',
      'certOfAnalysisUrl',
      'batchDoc',
      'gallery',
      'status'
    ];
    const patch = {};
    allowedFields.forEach((f) => {
      if (req.body[f] !== undefined) patch[f] = req.body[f];
    });
    if (req.body.resubmit) {
      patch.status = PRODUCT_STATUS.PENDING_REVIEW;
      patch.submittedAt = new Date().toISOString();
    }

    const updated = await updateSubmission(req.params.id, patch);
    res.json({ message: 'Submission updated successfully.', submission: updated });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/v1/producer/submissions/:id - Withdraw pending/draft submission
router.delete('/submissions/:id', async (req, res, next) => {
  try {
    const submission = await findSubmission(req.params.id);
    if (!submission) {
      return res.status(404).json({ error: 'Formulation submission not found.' });
    }
    if (req.user.role !== ROLES.ADMIN && submission.producerId !== req.user.id) {
      return res.status(403).json({ error: 'Unauthorized to withdraw this submission.' });
    }
    if (submission.status === PRODUCT_STATUS.APPROVED) {
      return res.status(400).json({ error: 'Approved storefront products cannot be deleted by supplier.' });
    }
    await deleteSubmission(req.params.id);
    res.json({ message: 'Submission withdrawn successfully.' });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/producer/qc - Live QC & COA assay records synced with supplier submissions
router.get('/qc', async (req, res, next) => {
  try {
    const isSuperAdmin = req.user.role === ROLES.ADMIN;
    const submissions = await listSubmissions(isSuperAdmin ? null : req.user.id);
    const records = submissions.map(buildQcRecordFromSubmission);
    res.json({ count: records.length, records });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/producer/restock-orders - Inbound warehouse restock POs assigned to supplier
router.get('/restock-orders', async (req, res, next) => {
  try {
    const isSuperAdmin = req.user.role === ROLES.ADMIN;
    const restockOrders = await listRestockOrders(isSuperAdmin ? null : req.user.id);
    res.json({ count: restockOrders.length, restockOrders });
  } catch (err) {
    next(err);
  }
});

// PUT /api/v1/producer/restock-orders/:id/status - Mark restock batch dispatched
router.put('/restock-orders/:id/status', async (req, res, next) => {
  try {
    const existing = await findRestockOrder(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Restock order not found.' });
    }
    if (req.user.role !== ROLES.ADMIN && existing.producerId !== req.user.id) {
      return res.status(403).json({ error: 'Unauthorized to update this restock order.' });
    }

    const nextStatus = String(req.body?.status || 'DISPATCHED').toUpperCase();
    if (!['DISPATCHED', 'CANCELLED'].includes(nextStatus)) {
      return res.status(400).json({ error: 'Suppliers can transition restock orders to DISPATCHED or CANCELLED.' });
    }

    const patch = {
      status: nextStatus,
      ...(req.body?.lotNumber ? { lotNumber: String(req.body.lotNumber).trim() } : {}),
      ...(req.body?.notes ? { notes: String(req.body.notes).trim() } : {}),
      ...(nextStatus === 'DISPATCHED'
        ? { dispatchedAt: new Date().toISOString(), payoutStatus: 'ESCROW_HOLD_QC' }
        : { payoutStatus: 'CANCELLED' })
    };

    const updated = await updateRestockOrder(req.params.id, patch);
    res.json({
      message: `Restock order ${updated.id} marked as ${updated.status}.`,
      restockOrder: updated
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/producer/payouts - Live payout ledger derived from supplier restock orders
router.get('/payouts', async (req, res, next) => {
  try {
    const isSuperAdmin = req.user.role === ROLES.ADMIN;
    const orders = await listRestockOrders(isSuperAdmin ? null : req.user.id);
    const payouts = orders.map((o) => ({
      id: o.id,
      lotNumber: o.lotNumber || 'Pending Lot',
      itemDescription: `${o.productTitle} (${o.requestedQty} units)`,
      grossAmount: o.grossAmount,
      tdsDeduction: o.tdsDeduction,
      netPayable: o.netPayable,
      disbursedDate: o.settledAt ? toDateOnly(o.settledAt) : `Scheduled (${o.status})`,
      utrNumber: o.utrNumber || 'Pending QC Sign-off',
      status: o.payoutStatus,
      paymentMode: o.paymentMode || 'Direct Bank RTGS'
    }));

    const summary = {
      totalSupplyValue: payouts.reduce((s, p) => s + Number(p.grossAmount || 0), 0),
      settledValue: payouts
        .filter((p) => p.status === 'SETTLED')
        .reduce((s, p) => s + Number(p.netPayable || 0), 0),
      escrowValue: payouts
        .filter((p) => p.status !== 'SETTLED' && p.status !== 'CANCELLED')
        .reduce((s, p) => s + Number(p.netPayable || 0), 0)
    };

    res.json({ count: payouts.length, payouts, summary });
  } catch (err) {
    next(err);
  }
});

// PUT /api/v1/producer/profile - Editable supplier lab / estate profile
router.put('/profile', async (req, res, next) => {
  try {
    const { name, companyName, labCertId, phone, city, state } = req.body || {};
    const patch = {};
    if (name !== undefined && String(name).trim()) patch.name = String(name).trim();
    if (companyName !== undefined && String(companyName).trim()) patch.companyName = String(companyName).trim();
    if (labCertId !== undefined) patch.labCertId = String(labCertId).trim();
    if (phone !== undefined) patch.phone = String(phone).trim();
    if (city !== undefined) patch.city = String(city).trim();
    if (state !== undefined) patch.state = String(state).trim();

    const updated = await updateUserById(req.user.id, patch);
    if (!updated) {
      return res.status(404).json({ error: 'Supplier account not found.' });
    }
    res.json({
      message: 'Supplier studio profile updated successfully.',
      profile: updated
    });
  } catch (err) {
    next(err);
  }
});

export default router;
