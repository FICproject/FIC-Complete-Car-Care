import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { verifyJWT, authorizeRoles, ok, fail } from '../middleware/auth.js';
import { ServiceCatalog } from '../models/ServiceCatalog.js';
import { FranchiseService } from '../models/FranchiseService.js';
import { Franchise } from '../models/Franchise.js';
import { emitRealtimeEvent } from '../services/realtime.js';
import { notify } from '../services/notificationService.js';

const router = express.Router();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SERVICE_UPLOAD_DIR = path.resolve(__dirname, '../../uploads/services');
fs.mkdirSync(SERVICE_UPLOAD_DIR, { recursive: true });

const IMAGE_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const DOC_EXTS = new Set(['.pdf', '.jpg', '.jpeg', '.png', '.xls', '.xlsx']);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, SERVICE_UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeBase = path.basename(file.originalname, ext).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 40);
    cb(null, `${Date.now()}-${Math.round(Math.random() * 1e6)}-${safeBase}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (file.fieldname === 'serviceImageFile') {
      if (!IMAGE_EXTS.has(ext)) return cb(new Error('Service image must be JPG, JPEG, PNG, or WEBP'));
      return cb(null, true);
    }
    if (file.fieldname === 'supportingDocuments') {
      if (!DOC_EXTS.has(ext)) return cb(new Error('Supporting documents must be PDF, JPG, JPEG, PNG, XLS, or XLSX'));
      return cb(null, true);
    }
    return cb(new Error('Unexpected upload field'), false);
  },
});

function handleServiceUpload(req, res, next) {
  upload.fields([
    { name: 'serviceImageFile', maxCount: 1 },
    { name: 'supportingDocuments', maxCount: 10 },
  ])(req, res, (err) => {
    if (err) return fail(res, err.message || 'File upload failed', 400);
    return next();
  });
}

function parseBool(val, fallback = false) {
  if (val === undefined || val === null) return fallback;
  if (typeof val === 'boolean') return val;
  return String(val).toLowerCase() === 'true';
}

function mapUploadedDocs(files = []) {
  return files.map((f) => ({
    url: `/uploads/services/${f.filename}`,
    name: f.originalname,
    mimeType: f.mimetype || '',
    extension: path.extname(f.originalname).replace('.', '').toUpperCase(),
    size: f.size || 0,
    uploadedAt: new Date(),
  }));
}

// 1. Public: Master Service Catalog
router.get('/master', async (_req, res) => {
  try {
    const items = await ServiceCatalog.find({ isActive: true }).sort({ categoryName: 1, serviceName: 1 }).lean();
    return ok(res, 'Master service catalog', items);
  } catch (err) {
    return fail(res, err.message || 'Failed to load master catalog', 500);
  }
});

// 2. Public: Approved & Active Customer-Facing Services (grouped by service)
router.get('/public', async (_req, res) => {
  try {
    const rows = await FranchiseService.find({
      approvalStatus: 'Approved',
      isActive: true,
      availability: true,
    })
      .populate('franchiseId', 'garageName workshopName city address phone pincode kycStatus isActive status')
      .sort({ updatedAt: -1 })
      .lean();

    const grouped = new Map();
    for (const r of rows) {
      const fr = r.franchiseId;
      if (!fr || fr.isActive === false) continue;
      const key = (r.masterServiceId ? String(r.masterServiceId) : r.serviceName.toLowerCase().trim());
      if (!grouped.has(key)) {
        grouped.set(key, {
          id: key,
          masterServiceId: r.masterServiceId || null,
          name: r.serviceName,
          category: r.category,
          shortDesc: r.description || `${r.category} service`,
          description: r.description || '',
          image: r.serviceImage || '/images/service-center.jpg',
          vehicleType: r.vehicleType,
          duration: r.estimatedDuration || `${r.estimatedDurationMins || 90} mins`,
          startingPrice: r.price,
          price: r.price,
          centers: [],
        });
      }
      const entry = grouped.get(key);
      if (r.price < entry.startingPrice) {
        entry.startingPrice = r.price;
        entry.price = r.price;
      }
      entry.centers.push({
        franchiseServiceId: r._id,
        franchiseId: fr._id,
        serviceCenterId: r.serviceCenterId || fr._id,
        centerName: fr.garageName || fr.workshopName || 'CCCP Service Hub',
        city: fr.city || '',
        address: fr.address || '',
        pincode: fr.pincode || '',
        phone: fr.phone || '',
        price: r.price,
        estimatedDuration: r.estimatedDuration || `${r.estimatedDurationMins || 90} mins`,
        availability: r.availability,
      });
    }

    return ok(res, 'Published services', Array.from(grouped.values()));
  } catch (err) {
    return fail(res, err.message || 'Failed to load published services', 500);
  }
});

// 3. Public: Services for a specific Service Center
router.get('/center/:centerId', async (req, res) => {
  try {
    const { centerId } = req.params;
    const rows = await FranchiseService.find({
      $or: [{ franchiseId: centerId }, { serviceCenterId: centerId }],
      approvalStatus: 'Approved',
      isActive: true,
      availability: true,
    })
      .sort({ serviceName: 1 })
      .lean();

    return ok(res, 'Center services', rows);
  } catch (err) {
    return fail(res, err.message || 'Failed to load center services', 500);
  }
});

// 3b. Public: Available Franchise Centers for a selected service & pincode
router.get('/available-centers', async (req, res) => {
  try {
    const serviceName = String(req.query.serviceName || '').trim().toLowerCase();
    const serviceId = String(req.query.serviceId || '').trim();
    const pincode = String(req.query.pincode || '').replace(/\D/g, '').slice(0, 6);
    const city = String(req.query.city || '').trim().toLowerCase();

    const rows = await FranchiseService.find({
      approvalStatus: 'Approved',
      isActive: true,
      availability: true,
    })
      .populate('franchiseId', 'garageName workshopName city district state address pincode approvedPincodes phone kycStatus isActive supportedModes')
      .lean();

    const matching = rows.filter((r) => {
      const fr = r.franchiseId;
      if (!fr || fr.kycStatus !== 'verified' || fr.isActive === false) return false;
      const nameMatch = serviceName && (r.serviceName || '').trim().toLowerCase() === serviceName;
      const idMatch = serviceId && (String(r.masterServiceId || '') === serviceId || String(r._id) === serviceId);
      if (serviceName || serviceId) {
        if (!nameMatch && !idMatch) return false;
      }
      if (pincode) {
        const pins = [fr.pincode, ...(fr.approvedPincodes || [])].map((p) => String(p || '').trim());
        const pinMatch = pins.includes(pincode);
        const cityMatch = city && (fr.city || '').toLowerCase() === city;
        return pinMatch || cityMatch;
      }
      return true;
    });

    const centers = matching.map((r) => {
      const fr = r.franchiseId;
      const pins = [fr.pincode, ...(fr.approvedPincodes || [])].map((p) => String(p || '').trim());
      return {
        id: String(fr._id),
        franchiseServiceId: String(r._id),
        name: fr.garageName || fr.workshopName || 'CCCP Service Hub',
        address: fr.address || '',
        city: fr.city || '',
        district: fr.district || '',
        state: fr.state || '',
        pincode: fr.pincode || '',
        phone: fr.phone || '+91 80 4123 9000',
        serviceName: r.serviceName,
        price: r.price,
        estimatedDuration: r.estimatedDuration || `${r.estimatedDurationMins || 90} mins`,
        exactPincodeMatch: Boolean(pincode && pins.includes(pincode)),
      };
    });

    centers.sort((a, b) => Number(b.exactPincodeMatch) - Number(a.exactPincodeMatch));
    return ok(res, 'Available centers for service', centers);
  } catch (err) {
    return fail(res, err.message || 'Failed to check service availability', 500);
  }
});

// 3c. Customer: Register Notify Me When Available
router.post('/notify-availability', verifyJWT, async (req, res) => {
  try {
    const { serviceId, serviceName, pincode, address } = req.body || {};
    notify({
      userId: req.user._id,
      title: 'Availability Alert Registered',
      body: `We will notify you when ${serviceName || 'this service'} becomes available in ${pincode || 'your area'}.`,
      category: 'system',
      subCategory: 'availability_alert',
      priority: 'low',
      eventKey: 'service.availability_alert_registered',
      link: '/services',
      mobileScreen: 'Services',
      entityType: 'service',
      entityId: serviceId || null,
      dedupeKey: `avail:${req.user._id}:${serviceId || serviceName || 'svc'}:${pincode || 'any'}`,
    }).catch(() => {});
    return ok(res, 'You will be notified when this service is available in your area.', {
      serviceId: serviceId || null,
      serviceName: serviceName || '',
      pincode: pincode || '',
      address: address || '',
    });
  } catch (err) {
    return fail(res, err.message || 'Failed to register notification', 500);
  }
});

// 4. Franchise Owner: List own services + summary stats
router.get('/franchise', verifyJWT, authorizeRoles('franchise_owner'), async (req, res) => {
  try {
    const franchise = await Franchise.findOne({ ownerId: req.user._id }).lean();
    if (!franchise) return fail(res, 'Franchise not found for this owner', 404);

    const services = await FranchiseService.find({ franchiseId: franchise._id })
      .sort({ updatedAt: -1 })
      .lean();

    const stats = {
      total: services.length,
      active: services.filter((s) => s.approvalStatus === 'Approved' && s.isActive).length,
      pending: services.filter((s) => s.approvalStatus === 'Pending').length,
      inactive: services.filter((s) => !s.isActive || !s.availability).length,
      rejected: services.filter((s) => s.approvalStatus === 'Rejected').length,
    };

    return ok(res, 'Franchise services', { franchise, services, stats });
  } catch (err) {
    return fail(res, err.message || 'Failed to load franchise services', 500);
  }
});

// 5. Franchise Owner: Submit new service request (or save Draft)
router.post('/franchise', verifyJWT, authorizeRoles('franchise_owner'), handleServiceUpload, async (req, res) => {
  try {
    const franchise = await Franchise.findOne({ ownerId: req.user._id }).lean();
    if (!franchise) return fail(res, 'Franchise not found for this owner', 404);

    const {
      masterServiceId = null,
      serviceName,
      category,
      description = '',
      price,
      vehicleType = 'Four Wheeler',
      estimatedDuration = '90 mins',
      estimatedDurationMins = 90,
      serviceImage = '',
      availability = true,
      isDraft = false,
      isNewServiceRequest = false,
    } = req.body || {};

    if (!serviceName || !category || price === undefined || price === '' || Number(price) < 0) {
      return fail(res, 'serviceName, category, and valid price are required', 400);
    }

    const existing = await FranchiseService.findOne({
      franchiseId: franchise._id,
      serviceName: serviceName.trim(),
    }).lean();
    if (existing) {
      return fail(res, 'This service is already assigned to your service center', 409);
    }

    const uploadedImage = req.files?.serviceImageFile?.[0];
    const finalImage = uploadedImage ? `/uploads/services/${uploadedImage.filename}` : (serviceImage || '');
    const supportingDocuments = mapUploadedDocs(req.files?.supportingDocuments || []);
    const draftFlag = parseBool(isDraft, false);

    const created = await FranchiseService.create({
      masterServiceId: masterServiceId || null,
      franchiseId: franchise._id,
      serviceCenterId: franchise._id,
      serviceName: serviceName.trim(),
      category: category.trim(),
      description,
      price: Number(price),
      vehicleType,
      estimatedDuration,
      estimatedDurationMins: Number(estimatedDurationMins) || 90,
      serviceImage: finalImage,
      supportingDocuments,
      availability: parseBool(availability, true),
      approvalStatus: draftFlag ? 'Draft' : 'Pending',
      isActive: false,
      isNewServiceRequest: parseBool(isNewServiceRequest, false) || !masterServiceId,
      submittedBy: req.user._id,
    });

    emitRealtimeEvent({ event: 'service:updated', data: { action: 'created', service: created }, franchiseIds: [franchise._id], roles: ['admin', 'service_sup'] });
    if (!draftFlag) {
      notify({
        targetRole: 'service_sup',
        franchiseId: franchise._id,
        title: 'New Service Awaiting Approval',
        body: `${franchise.garageName || 'A franchise'} submitted "${created.serviceName}" (₹${created.price}).`,
        category: 'approval',
        subCategory: 'service_submitted',
        priority: 'normal',
        eventKey: 'service.submitted_for_approval',
        link: '/admin-portal/services',
        mobileScreen: 'Approvals',
        entityType: 'service',
        entityId: created._id,
      }).catch(() => {});
    }
    return ok(res, draftFlag ? 'Service saved as draft' : 'Service submitted for admin approval', created, 201);
  } catch (err) {
    return fail(res, err.message || 'Failed to create franchise service', 500);
  }
});

// 6. Franchise Owner: Update service details / resubmit
router.patch('/franchise/:id', verifyJWT, authorizeRoles('franchise_owner'), handleServiceUpload, async (req, res) => {
  try {
    const franchise = await Franchise.findOne({ ownerId: req.user._id }).lean();
    if (!franchise) return fail(res, 'Franchise not found for this owner', 404);

    const service = await FranchiseService.findOne({ _id: req.params.id, franchiseId: franchise._id });
    if (!service) return fail(res, 'Service not found', 404);

    const allowed = ['serviceName', 'category', 'description', 'price', 'vehicleType', 'estimatedDuration', 'estimatedDurationMins', 'serviceImage', 'availability'];
    for (const k of allowed) {
      if (req.body[k] !== undefined) {
        if (k === 'availability') service[k] = parseBool(req.body[k], service[k]);
        else if (k === 'price' || k === 'estimatedDurationMins') service[k] = Number(req.body[k]);
        else service[k] = req.body[k];
      }
    }

    const uploadedImage = req.files?.serviceImageFile?.[0];
    if (uploadedImage) {
      service.serviceImage = `/uploads/services/${uploadedImage.filename}`;
    }

    if (req.body.existingDocuments !== undefined) {
      try {
        const kept = typeof req.body.existingDocuments === 'string'
          ? JSON.parse(req.body.existingDocuments)
          : req.body.existingDocuments;
        if (Array.isArray(kept)) {
          service.supportingDocuments = kept.filter(
            (doc) =>
              doc &&
              typeof doc === 'object' &&
              typeof doc.url === 'string' &&
              doc.url.startsWith('/uploads/services/')
          );
        }
      } catch {
        // ignore malformed existingDocuments
      }
    }

    const newDocs = mapUploadedDocs(req.files?.supportingDocuments || []);
    if (newDocs.length > 0) {
      service.supportingDocuments = [...(service.supportingDocuments || []), ...newDocs];
    }

    if (parseBool(req.body.resubmit, false) || service.approvalStatus === 'Rejected' || service.approvalStatus === 'Draft') {
      if (!parseBool(req.body.isDraft, false)) {
        service.approvalStatus = 'Pending';
        service.rejectionReason = '';
      }
    }

    await service.save();
    emitRealtimeEvent({
      event: 'service:updated',
      data: { action: 'updated', service },
      franchiseIds: [franchise._id],
      roles: ['admin', 'service_sup'],
      isPublic: service.approvalStatus === 'Approved',
    });
    const submittedForReview =
      !parseBool(req.body.isDraft, false) &&
      (parseBool(req.body.resubmit, false) || service.approvalStatus === 'Pending');
    if (submittedForReview) {
      notify({
        targetRole: 'service_sup',
        franchiseId: franchise._id,
        title: 'Service Resubmitted for Approval',
        body: `${franchise.garageName || 'A franchise'} updated "${service.serviceName}" for review.`,
        category: 'approval',
        subCategory: 'service_resubmitted',
        priority: 'normal',
        eventKey: 'service.resubmitted_for_approval',
        link: '/admin-portal/services',
        mobileScreen: 'Approvals',
        entityType: 'service',
        entityId: service._id,
        dedupeKey: `svc_resubmit:${service._id}`,
        dedupeWindowMs: 5 * 60 * 1000,
      }).catch(() => {});
    }
    return ok(res, 'Service updated', service);
  } catch (err) {
    return fail(res, err.message || 'Failed to update service', 500);
  }
});

// 7. Franchise Owner: Toggle availability
router.patch('/franchise/:id/availability', verifyJWT, authorizeRoles('franchise_owner'), async (req, res) => {
  try {
    const franchise = await Franchise.findOne({ ownerId: req.user._id }).lean();
    if (!franchise) return fail(res, 'Franchise not found for this owner', 404);

    const service = await FranchiseService.findOne({ _id: req.params.id, franchiseId: franchise._id });
    if (!service) return fail(res, 'Service not found', 404);

    service.availability = req.body.availability !== undefined ? Boolean(req.body.availability) : !service.availability;
    await service.save();
    emitRealtimeEvent({
      event: 'service:updated',
      data: { action: 'availability_changed', service },
      franchiseIds: [franchise._id],
      roles: ['admin', 'service_sup'],
      isPublic: service.approvalStatus === 'Approved',
    });
    return ok(res, 'Service availability updated', service);
  } catch (err) {
    return fail(res, err.message || 'Failed to update availability', 500);
  }
});

// 8. Franchise Owner: Delete service
router.delete('/franchise/:id', verifyJWT, authorizeRoles('franchise_owner'), async (req, res) => {
  try {
    const franchise = await Franchise.findOne({ ownerId: req.user._id }).lean();
    if (!franchise) return fail(res, 'Franchise not found for this owner', 404);

    const deleted = await FranchiseService.findOneAndDelete({ _id: req.params.id, franchiseId: franchise._id });
    if (!deleted) return fail(res, 'Service not found', 404);
    emitRealtimeEvent({
      event: 'service:updated',
      data: { action: 'deleted', serviceId: req.params.id, franchiseId: String(franchise._id) },
      franchiseIds: [franchise._id],
      roles: ['admin', 'service_sup'],
      isPublic: true,
    });
    return ok(res, 'Service deleted', { id: req.params.id });
  } catch (err) {
    return fail(res, err.message || 'Failed to delete service', 500);
  }
});

// 9. Admin: List all franchise service requests
router.get('/admin', verifyJWT, authorizeRoles('admin', 'service_sup'), async (req, res) => {
  try {
    const filter = {};
    if (req.query.status) filter.approvalStatus = req.query.status;
    const services = await FranchiseService.find(filter)
      .populate('franchiseId', 'workshopName city address phone ownerId')
      .sort({ updatedAt: -1 })
      .lean();
    return ok(res, 'All franchise services', services);
  } catch (err) {
    return fail(res, err.message || 'Failed to load admin services', 500);
  }
});

// 10. Admin: Approve service
router.patch('/admin/:id/approve', verifyJWT, authorizeRoles('admin', 'service_sup'), async (req, res) => {
  try {
    const service = await FranchiseService.findById(req.params.id).populate('franchiseId', 'ownerId workshopName');
    if (!service) return fail(res, 'Service not found', 404);

    if (service.isNewServiceRequest && !service.masterServiceId) {
      const master = await ServiceCatalog.create({
        categoryName: service.category,
        serviceName: service.serviceName,
        description: service.description,
        basePrice: service.price,
        estimatedDurationMins: service.estimatedDurationMins || 90,
        allowedModes: ['shop_visit', 'doorstep'],
        isActive: true,
      });
      service.masterServiceId = master._id;
    }

    service.approvalStatus = 'Approved';
    service.isActive = true;
    service.rejectionReason = '';
    service.reviewedBy = req.user._id;
    service.reviewedAt = new Date();
    await service.save();

    if (service.franchiseId?.ownerId) {
      notify({
        userId: service.franchiseId.ownerId,
        franchiseId: service.franchiseId?._id || null,
        title: 'Service Approved',
        body: `${service.serviceName} has been approved and published to customer platforms.`,
        category: 'approval',
        subCategory: 'service_approved',
        priority: 'high',
        eventKey: 'service.approved',
        link: '/franchise-portal/services',
        mobileScreen: 'Services',
        entityType: 'service',
        entityId: service._id,
      }).catch(() => {});
    }

    emitRealtimeEvent({
      event: 'service:updated',
      data: { action: 'approved', service },
      franchiseIds: [service.franchiseId?._id || service.franchiseId],
      roles: ['admin', 'service_sup'],
      isPublic: true,
    });
    return ok(res, 'Service approved and published', service);
  } catch (err) {
    return fail(res, err.message || 'Failed to approve service', 500);
  }
});

// 11. Admin: Reject service
router.patch('/admin/:id/reject', verifyJWT, authorizeRoles('admin', 'service_sup'), async (req, res) => {
  try {
    const service = await FranchiseService.findById(req.params.id).populate('franchiseId', 'ownerId workshopName');
    if (!service) return fail(res, 'Service not found', 404);

    service.approvalStatus = 'Rejected';
    service.isActive = false;
    service.rejectionReason = req.body.reason || req.body.rejectionReason || 'Does not meet CCCP service guidelines';
    service.reviewedBy = req.user._id;
    service.reviewedAt = new Date();
    await service.save();

    if (service.franchiseId?.ownerId) {
      notify({
        userId: service.franchiseId.ownerId,
        franchiseId: service.franchiseId?._id || null,
        title: 'Service Rejected',
        body: `${service.serviceName} was rejected: ${service.rejectionReason}`,
        category: 'approval',
        subCategory: 'service_rejected',
        priority: 'high',
        eventKey: 'service.rejected',
        link: '/franchise-portal/services',
        mobileScreen: 'Services',
        entityType: 'service',
        entityId: service._id,
      }).catch(() => {});
    }

    emitRealtimeEvent({
      event: 'service:updated',
      data: { action: 'rejected', serviceId: String(service._id) },
      franchiseIds: [service.franchiseId?._id || service.franchiseId],
      roles: ['admin', 'service_sup'],
      isPublic: true,
    });
    return ok(res, 'Service rejected', service);
  } catch (err) {
    return fail(res, err.message || 'Failed to reject service', 500);
  }
});

// 12. Admin: Activate / Deactivate approved service
router.patch('/admin/:id/status', verifyJWT, authorizeRoles('admin', 'service_sup'), async (req, res) => {
  try {
    const service = await FranchiseService.findById(req.params.id);
    if (!service) return fail(res, 'Service not found', 404);
    if (service.approvalStatus !== 'Approved') {
      return fail(res, 'Only approved services can be activated or deactivated', 400);
    }
    service.isActive = req.body.isActive !== undefined ? Boolean(req.body.isActive) : !service.isActive;
    await service.save();
    emitRealtimeEvent({
      event: 'service:updated',
      data: { action: service.isActive ? 'activated' : 'deactivated', service },
      franchiseIds: [service.franchiseId],
      roles: ['admin', 'service_sup'],
      isPublic: true,
    });
    return ok(res, `Service ${service.isActive ? 'activated' : 'deactivated'}`, service);
  } catch (err) {
    return fail(res, err.message || 'Failed to update service status', 500);
  }
});

// 13. Admin: Manage Master Service Catalog
router.post('/admin/master', verifyJWT, authorizeRoles('admin', 'service_sup'), async (req, res) => {
  try {
    const { categoryName, serviceName, description = '', basePrice, estimatedDurationMins = 90 } = req.body || {};
    if (!categoryName || !serviceName || basePrice === undefined) {
      return fail(res, 'categoryName, serviceName, and basePrice are required', 400);
    }
    const created = await ServiceCatalog.create({
      categoryName,
      serviceName,
      description,
      basePrice: Number(basePrice),
      estimatedDurationMins: Number(estimatedDurationMins) || 90,
      allowedModes: ['shop_visit', 'doorstep'],
      isActive: true,
    });
    emitRealtimeEvent({ event: 'service:updated', data: { action: 'master_created', service: created }, isPublic: true });
    return ok(res, 'Master service created', created, 201);
  } catch (err) {
    return fail(res, err.message || 'Failed to create master service', 500);
  }
});

export default router;
