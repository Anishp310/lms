const bcrypt = require('bcrypt');

/**
 * Seed file to ensure an admin user exists.
 * Run with: npx knex seed:run --knexfile db/Knexfile.js --env development
 */
exports.seed = async function (knex) {
  const email = 'admin@example.com';
  // Check if admin already exists
  const existing = await knex('users').where({ email }).first();
  if (existing) {
    console.log('Admin user already exists:', email);
    return;
  }

  const password = 'admin123'; // change this in production
  const hashed = await bcrypt.hash(password, 10);

  await knex('users').insert({
    name: 'Admin',
    email,
    password: hashed,
    role: 'admin',
    created_at: knex.fn.now(),
    updated_at: knex.fn.now(),
  });

  console.log('Admin user inserted:', email);
};
