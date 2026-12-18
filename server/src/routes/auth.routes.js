import { Router } from 'express';
import bcrypt from 'bcryptjs';
import {
  findUserByEmail,
  findUserById,
  createUser,
  updateUserById,
  sanitizeUser,
  listRoleApplications,
  findPendingRoleApplication,
  createRoleApplication
} from '../db/repo.js';
import { signToken, requireAuth, optionalAuth } from '../middleware/auth.js';
import { ROLES } from '../config/constants.js';
import { isDemoSeedEnabled } from '../config/env.js';
import { validatePasswordForRegistration } from '../utils/passwordValidator.js';
import { PARTNER_APPLICATION_ROLES } from '../utils/roleElevation.js';

const router = Router();

async function verifyPassword(user, rawPass, cleanPass) {
  const storedHash = user.passwordHash || user.password || '';
  if (storedHash.startsWith('$2a$') || storedHash.startsWith('$2b$') || storedHash.startsWith('$2y$')) {
    if (await bcrypt.compare(rawPass, storedHash)) return true;
    if (cleanPass !== rawPass && (await bcrypt.compare(cleanPass, storedHash))) return true;
  } else if (!isDemoSeedEnabled()) {
    return false;
  } else if (storedHash && (storedHash === rawPass || storedHash === cleanPass)) {
    return true;
  }

  if (
    isDemoSeedEnabled() &&
    user.passwordSecondary &&
    (user.passwordSecondary === rawPass || user.passwordSecondary === cleanPass)
  ) {
    return true;
  }
  return false;
}

// POST /api/v1/auth/login
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const cleanPass = String(password).trim();
    const rawPass = String(password);

    const matched = await findUserByEmail(cleanEmail);
    if (!matched || !(await verifyPassword(matched, rawPass, cleanPass))) {
      return res.status(401).json({ error: 'Incorrect credentials' });
    }

    const safeUser = sanitizeUser(matched);
    const token = signToken(safeUser);
    res.json({ token, user: safeUser });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/auth/register
router.post('/register', async (req, res, next) => {
  try {
    const { name, email, password, phone, companyName, gstNumber } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email and password are required.' });
    }

    const passwordCheck = validatePasswordForRegistration(password);
    if (!passwordCheck.isValid) {
      return res.status(400).json({ error: passwordCheck.message });
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const existing = await findUserByEmail(cleanEmail);
    if (existing) {
      return res.status(409).json({ error: 'User with this email already exists' });
    }

    const passwordHash = await bcrypt.hash(String(password), 10);
    const newUser = {
      id: `usr_${Date.now()}`,
      name: String(name).trim(),
      email: cleanEmail,
      passwordHash,
      password: passwordHash,
      phone: phone ? String(phone).trim() : '',
      role: ROLES.CUSTOMER,
      companyName: companyName ? String(companyName).trim() : '',
      gstNumber: gstNumber ? String(gstNumber).trim() : '',
      loyaltyPoints: 0,
      status: 'ACTIVE',
      createdAt: new Date().toISOString()
    };

    const created = await createUser(newUser);
    const safeUser = sanitizeUser(created);
    const token = signToken(safeUser);

    res.status(201).json({ token, user: safeUser });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/auth/me
router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

// PUT /api/v1/auth/profile - Update editable customer/user account details
router.put('/profile', requireAuth, async (req, res, next) => {
  try {
    const { name, phone, city, state, pincode, addresses } = req.body || {};
    const patch = {};

    if (name !== undefined) {
      const cleanName = String(name).trim();
      if (!cleanName) {
        return res.status(400).json({ error: 'Name cannot be empty.' });
      }
      patch.name = cleanName;
    }
    if (phone !== undefined) patch.phone = String(phone).trim();
    if (city !== undefined) patch.city = String(city).trim();
    if (state !== undefined) patch.state = String(state).trim();
    if (pincode !== undefined) {
      const cleanPin = String(pincode).replace(/\D/g, '').slice(0, 6);
      if (cleanPin && cleanPin.length !== 6) {
        return res.status(400).json({ error: 'Pincode must be a valid 6-digit number.' });
      }
      patch.pincode = cleanPin;
    }
    if (Array.isArray(addresses)) {
      patch.addresses = addresses
        .slice(0, 10)
        .map((a, idx) => ({
          id: a?.id || `addr_${Date.now()}_${idx}`,
          label: a?.label ? String(a.label).trim() : 'Primary Address',
          street: String(a?.street || '').trim(),
          city: String(a?.city || '').trim(),
          state: String(a?.state || '').trim(),
          pincode: String(a?.pincode || '').replace(/\D/g, '').slice(0, 6),
          isDefault: Boolean(a?.isDefault ?? idx === 0)
        }));
    }

    const updated = await updateUserById(req.user.id, patch);
    if (!updated) {
      return res.status(404).json({ error: 'User account not found.' });
    }

    const safeUser = sanitizeUser(updated);
    const token = signToken(safeUser);
    res.json({
      message: 'Account details updated successfully.',
      user: safeUser,
      token
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/auth/wishlist
router.get('/wishlist', requireAuth, async (req, res, next) => {
  try {
    const user = await findUserById(req.user.id);
    const productIds = Array.isArray(user?.wishlist) ? user.wishlist : [];
    res.json({ count: productIds.length, productIds });
  } catch (err) {
    next(err);
  }
});

// PUT /api/v1/auth/wishlist - Replace saved wishlist product IDs
router.put('/wishlist', requireAuth, async (req, res, next) => {
  try {
    const rawIds = Array.isArray(req.body?.productIds) ? req.body.productIds : [];
    const deduped = [...new Set(rawIds.map((id) => String(id).trim()).filter(Boolean))];
    const updated = await updateUserById(req.user.id, { wishlist: deduped });
    if (!updated) {
      return res.status(404).json({ error: 'User account not found.' });
    }
    res.json({
      message: 'Wishlist updated.',
      count: deduped.length,
      productIds: deduped
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/auth/wishlist/toggle - Toggle a single product ID in wishlist
router.post('/wishlist/toggle', requireAuth, async (req, res, next) => {
  try {
    const productId = String(req.body?.productId || '').trim();
    if (!productId) {
      return res.status(400).json({ error: 'productId is required.' });
    }
    const user = await findUserById(req.user.id);
    if (!user) {
      return res.status(404).json({ error: 'User account not found.' });
    }
    const current = Array.isArray(user.wishlist) ? user.wishlist : [];
    const exists = current.includes(productId);
    const nextList = exists ? current.filter((id) => id !== productId) : [productId, ...current];
    await updateUserById(req.user.id, { wishlist: nextList });

    res.json({
      added: !exists,
      count: nextList.length,
      productIds: nextList
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/auth/role-applications - List authenticated user's partner upgrade applications
router.get('/role-applications', requireAuth, async (req, res, next) => {
  try {
    const applications = await listRoleApplications({ userId: req.user.id });
    res.json({ count: applications.length, applications });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/auth/role-applications - Submit partner/role upgrade application (requires Admin approval)
router.post('/role-applications', optionalAuth, async (req, res, next) => {
  try {
    const body = req.body || {};
    const requestedRole = String(body.requestedRole || '').trim().toUpperCase();

    if (!PARTNER_APPLICATION_ROLES.includes(requestedRole)) {
      return res.status(400).json({
        error: `Please select a valid partner role: ${PARTNER_APPLICATION_ROLES.join(', ')}.`
      });
    }

    const cleanCompany = String(body.companyName || '').trim();
    const cleanCity = String(body.city || '').trim();
    const cleanState = String(body.state || '').trim();
    const cleanGst = String(body.gstNumber || '').trim().toUpperCase();
    const cleanLabCert = String(body.labCertId || '').trim().toUpperCase();
    const cleanVehicleType = String(body.vehicleType || '').trim();
    const cleanVehicleNumber = String(body.vehicleNumber || '').trim().toUpperCase();
    const cleanDeliveryZone = String(body.deliveryZone || '').trim();
    const cleanTier = String(body.requestedTier || '').trim();
    const cleanPortfolioUrl = String(body.portfolioUrl || '').trim();
    const cleanExperience = String(body.experienceNotes || '').trim();

    if ((requestedRole === ROLES.DEALER || requestedRole === ROLES.PRODUCER) && !cleanCompany && !req.user?.companyName) {
      return res.status(400).json({
        error: requestedRole === ROLES.DEALER
          ? 'Business / Firm Name is required for Wholesaler applications.'
          : 'Apiary / Laboratory Name is required for Vendor applications.'
      });
    }

    if (requestedRole === ROLES.DELIVERY_PARTNER && (!cleanVehicleType || !cleanDeliveryZone)) {
      return res.status(400).json({
        error: 'Vehicle type and preferred delivery zone are required for Delivery Partner applications.'
      });
    }

    let targetUser = req.user || null;
    let issuedToken = null;

    if (targetUser) {
      if (targetUser.role === ROLES.ADMIN) {
        return res.status(400).json({ error: 'Administrator accounts already hold full platform access.' });
      }
      if (targetUser.role === requestedRole) {
        return res.status(400).json({ error: `Your account already has the ${requestedRole} role.` });
      }
      const existingPending = await findPendingRoleApplication(targetUser.id, requestedRole);
      if (existingPending) {
        return res.status(409).json({
          error: `You already have a pending ${requestedRole} application under review by Admin.`
        });
      }
    } else {
      const cleanName = String(body.name || '').trim();
      const cleanEmail = String(body.email || '').trim().toLowerCase();
      const rawPassword = String(body.password || '');

      if (!cleanName || !cleanEmail || !rawPassword) {
        return res.status(400).json({
          error: 'Full name, email address, and password are required to create your Good Bee account and submit an application.'
        });
      }

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        return res.status(400).json({ error: 'Please enter a valid email address.' });
      }

      const existingUser = await findUserByEmail(cleanEmail);
      if (existingUser) {
        return res.status(409).json({
          error: 'An account with this email already exists. Please sign in first to submit your partner application.'
        });
      }

      const passwordCheck = validatePasswordForRegistration(rawPassword);
      if (!passwordCheck.isValid) {
        return res.status(400).json({ error: passwordCheck.message });
      }

      const passwordHash = await bcrypt.hash(rawPassword, 10);
      const created = await createUser({
        id: `usr_${Date.now()}`,
        name: cleanName,
        email: cleanEmail,
        passwordHash,
        password: passwordHash,
        phone: String(body.phone || '').trim(),
        role: ROLES.CUSTOMER, // Strict default: remains CUSTOMER until Admin approves
        city: cleanCity,
        state: cleanState,
        loyaltyPoints: 0,
        status: 'ACTIVE',
        createdAt: new Date().toISOString()
      });

      targetUser = sanitizeUser(created);
      issuedToken = signToken(targetUser);
    }

    const application = await createRoleApplication({
      id: `app_role_${Date.now()}_${Math.floor(100 + Math.random() * 899)}`,
      userId: targetUser.id,
      applicantName: String(body.name || targetUser.name).trim(),
      applicantEmail: targetUser.email,
      applicantPhone: String(body.phone || targetUser.phone || '').trim(),
      currentRole: targetUser.role || ROLES.CUSTOMER,
      requestedRole,
      companyName: cleanCompany || targetUser.companyName || '',
      gstNumber: cleanGst,
      labCertId: cleanLabCert,
      city: cleanCity || targetUser.city || '',
      state: cleanState || targetUser.state || '',
      vehicleType: cleanVehicleType,
      vehicleNumber: cleanVehicleNumber,
      deliveryZone: cleanDeliveryZone,
      requestedTier: cleanTier || (requestedRole === ROLES.DEALER ? 'Gold Tier Partner' : ''),
      portfolioUrl: cleanPortfolioUrl,
      experienceNotes: cleanExperience,
      status: 'PENDING',
      createdAt: new Date().toISOString()
    });

    res.status(201).json({
      message: issuedToken
        ? 'Your Good Bee Customer account was created and your partner application has been sent to Admin for approval.'
        : 'Application submitted! Your account stays a Customer account until Admin approves your request.',
      application,
      ...(issuedToken ? { token: issuedToken, user: targetUser } : {})
    });
  } catch (err) {
    next(err);
  }
});

export default router;
