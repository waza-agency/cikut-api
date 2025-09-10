const { execSync } = require('child_process');

beforeAll(() => {
  try {
    execSync('createdb podio_express_test', { stdio: 'ignore' });
  } catch (error) {
    console.log('Test database may already exist or PostgreSQL not running');
  }
});

afterAll(() => {
  try {
    execSync('dropdb --if-exists podio_express_test', { stdio: 'ignore' });
  } catch (error) {
    console.log('Could not drop test database');
  }
});