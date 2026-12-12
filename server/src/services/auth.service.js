// Login + profile logic (docs/06 §2): bcrypt compare → JWT issue.
const bcrypt = require('bcrypt');
const { findByEmail, findById } = require('../repositories/user.repo');
const { signToken } = require('../utils/token.util');

const publicUser = (u) => ({
  id: u.id,
  fullName: u.full_name,
  email: u.email,
  role: u.role,
  departmentId: u.department_id ?? null
});

async function login(email, password) {
  const user = await findByEmail(email);
  const ok = user && (await bcrypt.compare(password, user.password_hash));
  if (!ok) {
    const err = new Error('Invalid email or password');
    err.status = 401;
    err.code = 'INVALID_CREDENTIALS';
    throw err;
  }
  return { token: signToken(user), user: publicUser(user) };
}

async function me(id) {
  const user = await findById(id);
  if (!user) {
    const err = new Error('User no longer exists');
    err.status = 401;
    err.code = 'UNAUTHORIZED';
    throw err;
  }
  return { ...publicUser(user), departmentName: user.department_name || null };
}

module.exports = { login, me };
