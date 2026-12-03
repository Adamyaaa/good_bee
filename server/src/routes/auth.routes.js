import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { findUserByEmail, findUserById, createUser, updateUserById, sanitizeUser } from '../db/repo.js';
import { signToken, requireAuth } from '../middleware/auth.js';
import { ROLES } from '../config/constants.js';
import { validatePasswordForRegistration } from '../utils/passwordValidator.js';

const router = Router();

async function verifyPassword(user, rawPass, cleanPass) {
  const storedHash = user.passwordHash || user.password || '';
  if (storedHash.startsWith('$2a$') || storedHash.startsWith('$2b$') || storedHash.startsWith('$2y$')) {
    if (await bcrypt.compare(rawPass, storedHash)) return true;
    if (cleanPass !== rawPass && (await bcrypt.compare(cleanPass, storedHash))) return true;
  } else if (storedHash && (storedHash === rawPass || storedHash === cleanPass)) {
    return true;
  }

  if (user.passwordSecondary && (user.passwordSecondary === rawPass || user.passwordSecondary === cleanPass)) {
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

export default router;
