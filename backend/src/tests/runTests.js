process.env.NODE_ENV = 'test';
import mongoose from 'mongoose';
import http from 'http';
import app from '../server.js';
import { connectDB, disconnectDB } from '../config/db.js';
import User from '../models/User.js';
import Property from '../models/Property.js';
import Booking from '../models/Booking.js';
import { seedDatabase } from '../seed.js';

let server;
const TEST_PORT = 5099;

const makeRequest = (options, postData) => {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        try {
          const parsed = data ? JSON.parse(data) : {};
          resolve({ status: res.statusCode, headers: res.headers, body: parsed });
        } catch {
          resolve({ status: res.statusCode, headers: res.headers, raw: data });
        }
      });
    });

    req.on('error', (e) => reject(e));

    if (postData) {
      req.write(typeof postData === 'string' ? postData : JSON.stringify(postData));
    }
    req.end();
  });
};

async function runTestSuite() {
  console.log('🧪 Starting StaySphere Comprehensive Security & Feature Automated Test Suite...\n');
  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`  ✅ PASS: ${message}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${message}`);
      failed++;
    }
  }

  try {
    // 1. Connect to DB and start test server
    console.log('1️⃣ Setting up database and test server...');
    await connectDB();
    await seedDatabase();
    await Booking.deleteMany({}); // Clear previous test reservations for repeatable runs

    server = await new Promise((resolve) => {
      const s = app.listen(TEST_PORT, () => resolve(s));
    });
    console.log(`Test server running on port ${TEST_PORT}\n`);

    // 2. Test Health Check
    console.log('2️⃣ Testing Health Check Route:');
    const healthRes = await makeRequest({
      hostname: 'localhost',
      port: TEST_PORT,
      path: '/api/health',
      method: 'GET',
    });
    assert(healthRes.status === 200, 'GET /api/health returns 200 OK');
    assert(healthRes.body.status === 'online', 'Health status is online');

    // 3. Test Student Registration & Rate Limiting Headers
    console.log('\n3️⃣ Testing User Registration, Role Assignment & Rate Limiter:');
    const testEmail = `test.student.${Date.now()}@staysphere.com`;
    const regRes = await makeRequest(
      {
        hostname: 'localhost',
        port: TEST_PORT,
        path: '/api/auth/register',
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      },
      {
        name: 'Test Student',
        email: testEmail,
        password: 'Password123!',
        role: 'student',
        phone: '+91 99999 11111',
        college: 'IIT Delhi',
      }
    );
    assert(regRes.status === 201, 'POST /api/auth/register returns 201 Created');
    assert(!!regRes.body.token, 'Registration returns valid JWT token');
    assert(regRes.body.user?.role === 'student', 'User role assigned as student');
    assert(
      regRes.headers['x-ratelimit-limit'] !== undefined,
      'Rate limit header X-RateLimit-Limit is present on auth endpoint'
    );

    const studentToken = regRes.body.token;

    // 4. Test User Login
    console.log('\n4️⃣ Testing User Authentication & Password Hashing:');
    const loginRes = await makeRequest(
      {
        hostname: 'localhost',
        port: TEST_PORT,
        path: '/api/auth/login',
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      },
      {
        email: testEmail,
        password: 'Password123!',
      }
    );
    assert(loginRes.status === 200, 'POST /api/auth/login returns 200 OK');
    assert(!!loginRes.body.token, 'Login yields JWT token');

    // 5. Test Owner Authentication
    console.log('\n5️⃣ Testing Owner Authentication:');
    const ownerLoginRes = await makeRequest(
      {
        hostname: 'localhost',
        port: TEST_PORT,
        path: '/api/auth/login',
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      },
      {
        email: 'owner@staysphere.com',
        password: 'Owner123!',
      }
    );
    assert(ownerLoginRes.status === 200, 'Owner logs in successfully');
    assert(ownerLoginRes.body.user?.role === 'owner', 'User role is owner');
    const ownerToken = ownerLoginRes.body.token;

    // 6. Test Dataset Size (Requirement #4: At least 20 realistic listings)
    console.log('\n6️⃣ Testing Expanded Property Dataset & Idempotent Seeding:');
    const totalProps = await Property.countDocuments();
    assert(totalProps >= 20, `Database contains ${totalProps} listings (>= 20 required)`);

    // Re-run seeder to verify idempotence
    await seedDatabase();
    const totalPropsAfterReSeed = await Property.countDocuments();
    assert(
      totalPropsAfterReSeed === totalProps,
      `Idempotent seeder preserves exact count (${totalPropsAfterReSeed}) without duplicates`
    );

    // 7. Test Distinct 360 Virtual Tours (Requirement #3)
    console.log('\n7️⃣ Testing Distinct 360-Degree Panorama Configurations:');
    const allProps = await Property.find({ 'virtualTour.panoramaUrl': { $exists: true, $ne: null } });
    const distinctPanoUrls = new Set(allProps.map((p) => p.virtualTour.panoramaUrl));
    assert(
      distinctPanoUrls.size > 1,
      `Found ${distinctPanoUrls.size} distinct panorama sources across properties (not global single URL)`
    );

    const nonTourProps = await Property.find({ virtualTour: null });
    assert(
      nonTourProps.length > 0,
      `Verified ${nonTourProps.length} properties correctly flag virtualTour as null when no genuine 360 is mapped`
    );

    // Verify all properties have 5-8 photos in gallery
    const everyPropHasRichGallery = allProps.every((p) => p.gallery && p.gallery.length >= 5);
    assert(
      everyPropHasRichGallery,
      'Every property has at least 5-8 categorized photographs in gallery'
    );

    // Verify multi-scene tour configuration
    const multiSceneTours = allProps.filter((p) => p.virtualTour?.scenes?.length >= 2);
    assert(
      multiSceneTours.length > 0,
      `Verified ${multiSceneTours.length} properties have multi-scene virtual tours (Bedroom, Balcony, Lounge)`
    );

    // 8. Test Property Search & Filters API
    console.log('\n8️⃣ Testing Property Search & Filters API:');
    const propRes = await makeRequest({
      hostname: 'localhost',
      port: TEST_PORT,
      path: '/api/properties?city=Bangalore',
      method: 'GET',
    });
    assert(propRes.status === 200, 'GET /api/properties?city=Bangalore returns 200 OK');
    assert(Array.isArray(propRes.body), 'Properties response is an array');
    assert(propRes.body.length > 0, 'Found listings in Bangalore');

    const sampleProperty = propRes.body[0];
    const targetRoom = sampleProperty.rooms[0];
    const targetBed = targetRoom.beds[0];

    // 9. Test Student Bed Booking
    console.log('\n9️⃣ Testing Bed Reservation System:');
    const startDate = new Date(Date.now() + 86400000 * 2).toISOString();
    const endDate = new Date(Date.now() + 86400000 * 92).toISOString();

    const bookRes = await makeRequest(
      {
        hostname: 'localhost',
        port: TEST_PORT,
        path: '/api/bookings',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${studentToken}`,
        },
      },
      {
        propertyId: sampleProperty._id,
        propertyTitle: sampleProperty.title,
        propertyAddress: sampleProperty.address.street,
        roomId: targetRoom.roomId,
        roomNumber: targetRoom.roomNumber,
        bedId: targetBed.bedId,
        bedNumber: targetBed.bedNumber,
        startDate,
        endDate,
        durationMonths: 3,
        monthlyRent: targetRoom.rentPerBed,
        securityDeposit: 10000,
        maintenanceFee: 1000,
        totalPaid: 20500,
        emergencyContact: '+91 99999 00000',
        collegeOrCompany: 'IIT Delhi',
      }
    );
    assert(bookRes.status === 201, 'POST /api/bookings returns 201 Created');
    assert(!!bookRes.body.booking?.bookingReference, 'Booking generates unique booking reference');
    const createdBookingId = bookRes.body.booking._id;

    // 10. Test Duplicate / Overlapping Booking Prevention (Requirement #15)
    console.log('\n🔟 Testing Overlapping & Duplicate Booking Prevention (Requirement #15):');
    const overlapRes = await makeRequest(
      {
        hostname: 'localhost',
        port: TEST_PORT,
        path: '/api/bookings',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${studentToken}`,
        },
      },
      {
        propertyId: sampleProperty._id,
        propertyTitle: sampleProperty.title,
        roomId: targetRoom.roomId,
        roomNumber: targetRoom.roomNumber,
        bedId: targetBed.bedId, // Exact same bed!
        bedNumber: targetBed.bedNumber,
        startDate: new Date(Date.now() + 86400000 * 10).toISOString(), // Overlaps!
        endDate: new Date(Date.now() + 86400000 * 40).toISOString(),
        monthlyRent: targetRoom.rentPerBed,
        totalPaid: 15000,
      }
    );
    assert(
      overlapRes.status === 409,
      'POST /api/bookings with overlapping date returns 409 Conflict'
    );
    assert(
      overlapRes.body.success === false,
      'Overlapping booking is rejected with error explanation'
    );

    // 11. Role Authorization: Student CANNOT delete a property (403 Forbidden)
    console.log('\n1️⃣1️⃣ Testing Role-Based Security: Student Restricted from Owner Operations:');
    const studentDeleteRes = await makeRequest({
      hostname: 'localhost',
      port: TEST_PORT,
      path: `/api/properties/${sampleProperty._id}`,
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${studentToken}`,
      },
    });
    assert(
      studentDeleteRes.status === 403,
      'DELETE /api/properties/:id as student returns 403 Forbidden'
    );

    // Student cannot access /api/bookings (all bookings)
    const studentAllBookingsRes = await makeRequest({
      hostname: 'localhost',
      port: TEST_PORT,
      path: '/api/bookings',
      method: 'GET',
      headers: {
        Authorization: `Bearer ${studentToken}`,
      },
    });
    assert(
      studentAllBookingsRes.status === 403,
      'GET /api/bookings as student returns 403 Forbidden'
    );

    // 12. Cross-Owner Isolation (Owner B cannot modify/delete Owner A's property)
    console.log('\n1️⃣2️⃣ Testing Cross-Owner Isolation (Resource Ownership Checks):');
    // Register Owner B
    const ownerBRes = await makeRequest(
      {
        hostname: 'localhost',
        port: TEST_PORT,
        path: '/api/auth/register',
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      },
      {
        name: 'Rival Owner',
        email: `rival.owner.${Date.now()}@staysphere.com`,
        password: 'Password123!',
        role: 'owner',
        phone: '+91 88888 22222',
        company: 'Rival Properties',
      }
    );
    const ownerBToken = ownerBRes.body.token;

    // Owner B attempts to delete property owned by Owner A
    const rivalDeleteRes = await makeRequest({
      hostname: 'localhost',
      port: TEST_PORT,
      path: `/api/properties/${sampleProperty._id}`,
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${ownerBToken}`,
      },
    });
    assert(
      rivalDeleteRes.status === 403,
      "Owner B modifying Owner A's property returns 403 Forbidden"
    );

    // 13. Test Saved Properties Endpoint
    console.log('\n1️⃣3️⃣ Testing Student Saved Properties (Save / Unsave):');
    const saveRes = await makeRequest({
      hostname: 'localhost',
      port: TEST_PORT,
      path: `/api/auth/saved-properties/${sampleProperty._id}`,
      method: 'POST',
      headers: {
        Authorization: `Bearer ${studentToken}`,
      },
    });
    assert(saveRes.status === 200, 'POST /api/auth/saved-properties/:id returns 200 OK');
    assert(saveRes.body.isSaved === true, 'Property marked as saved');

    const getSavedRes = await makeRequest({
      hostname: 'localhost',
      port: TEST_PORT,
      path: '/api/auth/saved-properties',
      method: 'GET',
      headers: {
        Authorization: `Bearer ${studentToken}`,
      },
    });
    assert(getSavedRes.status === 200, 'GET /api/auth/saved-properties returns 200 OK');
    assert(
      Array.isArray(getSavedRes.body) && getSavedRes.body.length > 0,
      'Saved properties list includes the saved property'
    );

    // Toggle off
    const unsaveRes = await makeRequest({
      hostname: 'localhost',
      port: TEST_PORT,
      path: `/api/auth/saved-properties/${sampleProperty._id}`,
      method: 'POST',
      headers: {
        Authorization: `Bearer ${studentToken}`,
      },
    });
    assert(unsaveRes.body.isSaved === false, 'Property toggled off and removed from saved');

    // 14. Test Student Profile Update
    console.log('\n1️⃣4️⃣ Testing Student Profile Update:');
    const profileRes = await makeRequest(
      {
        hostname: 'localhost',
        port: TEST_PORT,
        path: '/api/auth/profile',
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${studentToken}`,
        },
      },
      {
        name: 'Aarav Sharma Updated',
        college: 'BITS Pilani',
        phone: '+91 98765 00000',
      }
    );
    assert(profileRes.status === 200, 'PUT /api/auth/profile returns 200 OK');
    assert(
      profileRes.body.user?.college === 'BITS Pilani',
      'Student profile updated with new college'
    );

    // 15. Test Physical Visit Scheduling
    console.log('\n1️⃣5️⃣ Testing Physical Visit Scheduling API:');
    const visitRes = await makeRequest(
      {
        hostname: 'localhost',
        port: TEST_PORT,
        path: '/api/visits',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${studentToken}`,
        },
      },
      {
        propertyId: sampleProperty._id,
        propertyTitle: sampleProperty.title,
        propertyAddress: sampleProperty.address.street,
        visitDate: '2026-10-25',
        timeSlot: '11:00 AM - 12:00 PM',
        visitorName: 'Test Student',
        visitorPhone: '+91 99999 11111',
      }
    );
    assert(visitRes.status === 201, 'POST /api/visits returns 201 Created');
    assert(visitRes.body.visit?.status === 'Confirmed', 'Visit status is Confirmed');

    console.log(`\n======================================================`);
    console.log(`🏁 TEST SUITE COMPLETE: ${passed} PASSED, ${failed} FAILED`);
    console.log(`======================================================\n`);

    if (failed > 0) {
      process.exit(1);
    }
  } catch (err) {
    console.error('Test Suite Exception:', err);
    process.exit(1);
  } finally {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await disconnectDB();
    process.exit(failed > 0 ? 1 : 0);
  }
}

runTestSuite();
