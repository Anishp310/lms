const knex = require('../knex');

exports.seed = async function() {
  // Clear existing data
  await knex('issues').del();
  await knex('members').del();
  await knex('books').del();
  await knex('users').del();

  // Users
  await knex('users').insert([
    {
      name: 'Admin User',
      email: 'admin@library.com',
      password: '$2a$12$kUO.Su.lu2lE/qIO3Cx1sulG1ygj9NLu.zxz7Sv5Q/Aga6nKC2Yb.', // admin123
      role: 'admin'
    }
  ]);

  // Books
  await knex('books').insert([
    { title: 'The Great Gatsby', author: 'F. Scott Fitzgerald', isbn: '9780743273565', quantity: 5, available: 5 },
    { title: 'To Kill a Mockingbird', author: 'Harper Lee', isbn: '9780061120084', quantity: 4, available: 4 },
    { title: '1984', author: 'George Orwell', isbn: '9780451524935', quantity: 6, available: 6 }
  ]);

  // Members
  await knex('members').insert([
    { name: 'John Doe', email: 'john@example.com', phone: '1234567890', join_date: '2024-01-15' },
    { name: 'Jane Smith', email: 'jane@example.com', phone: '0987654321', join_date: '2024-02-20' }
  ]);
};


// npx knex seed:run --knexfile db/Knexfile.js --env development