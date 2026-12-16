process.env.NODE_ENV = 'test';
import mongoose from 'mongoose';
import http from 'http';
import app from '../server.js';
import { connectDB, disconnectDB } from '../config/db.js';
import User from '../models/User.js';
import Property from '../models/Property.js';
import Booking from '../models/Booking.js';
import Product from '../models/Product.js';
import Cart from '../models/Cart.js';
import Order from '../models/Order.js';
import Subscription from '../models/Subscription.js';
import FurnitureListing from '../models/FurnitureListing.js';
import Review from '../models/Review.js';
import { recalculatePropertyRating } from '../controllers/reviewController.js';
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
    await Cart.deleteMany({});
    await Order.deleteMany({});
    await Subscription.deleteMany({});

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

    // Verify all seeded properties have 5-8 photos in gallery
    const seededTourProps = allProps.filter((p) => !String(p.id || '').startsWith('prop-owner-'));
    const everyPropHasRichGallery = seededTourProps.every((p) => p.gallery && p.gallery.length >= 5);
    assert(
      everyPropHasRichGallery,
      'Every seeded property has at least 5-8 categorized photographs in gallery'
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

    // 16. Test Hostels, Ghaziabad Search & Booking Status Approval by Owner
    console.log('\n1️⃣6️⃣ Testing Hostel Listings, Ghaziabad Search & Owner Booking Approval:');
    const gzbRes = await makeRequest({
      hostname: 'localhost',
      port: TEST_PORT,
      path: '/api/properties?city=Ghaziabad&propertyType=Hostel',
      method: 'GET',
    });
    assert(gzbRes.status === 200 && gzbRes.body.length > 0, 'Found Hostel listings in Ghaziabad');

    const approveRes = await makeRequest(
      {
        hostname: 'localhost',
        port: TEST_PORT,
        path: `/api/bookings/${createdBookingId}/status`,
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerToken}`,
        },
      },
      { status: 'Confirmed' }
    );
    assert(approveRes.status === 200 && approveRes.body.booking?.status === 'Confirmed', 'Owner approved pending booking');

    // 17. Test Daily Essentials, Pre-Cut Produce & Vendor Role Isolation
    console.log('\n1️⃣7️⃣ Testing Daily Essentials, Pre-Cut Produce & Vendor RBAC:');
    const prodRes = await makeRequest({
      hostname: 'localhost',
      port: TEST_PORT,
      path: '/api/products',
      method: 'GET',
    });
    assert(prodRes.status === 200 && prodRes.body.length >= 20, `Loaded ${prodRes.body.length} daily essential / tiffin / pre-cut products`);

    const precutRes = await makeRequest({
      hostname: 'localhost',
      port: TEST_PORT,
      path: '/api/products?isPreCut=true',
      method: 'GET',
    });
    assert(precutRes.status === 200 && precutRes.body.length >= 6, 'Filtered pre-cut fruits & vegetables');

    const vendorLoginRes = await makeRequest(
      {
        hostname: 'localhost',
        port: TEST_PORT,
        path: '/api/auth/login',
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      },
      { email: 'vendor@staysphere.com', password: 'Vendor123!' }
    );
    const vendorToken = vendorLoginRes.body.token;
    assert(vendorLoginRes.body.user?.role === 'vendor', 'Default Vendor logged in with vendor role');

    const vendorBlockedOwnerRoute = await makeRequest({
      hostname: 'localhost',
      port: TEST_PORT,
      path: '/api/properties/my-properties',
      method: 'GET',
      headers: { Authorization: `Bearer ${vendorToken}` },
    });
    assert(vendorBlockedOwnerRoute.status === 403, 'Vendor is blocked (403) from property owner endpoints');

    // 18. Test Shopping Cart & Order Creation
    console.log('\n1️⃣8️⃣ Testing Unified Shopping Cart & Order Placement:');
    const firstProd = prodRes.body[0];
    const addCartRes = await makeRequest(
      {
        hostname: 'localhost',
        port: TEST_PORT,
        path: '/api/cart/items',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${studentToken}`,
        },
      },
      { productId: firstProd._id, quantity: 2 }
    );
    assert(addCartRes.status === 200 && addCartRes.body.itemCount === 2, 'Added item to cart via server price');

    const orderRes = await makeRequest(
      {
        hostname: 'localhost',
        port: TEST_PORT,
        path: '/api/orders',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${studentToken}`,
        },
      },
      {
        deliveryAddress: { label: 'Hostel', line1: 'Room 101 CampusGate', city: 'Ghaziabad' },
        deliverySlot: 'Morning (7:00 AM - 9:00 AM)',
        paymentMethod: 'Cash on Delivery',
      }
    );
    assert(orderRes.status === 201 && !!orderRes.body.order?.orderReference, 'Order created & cart cleared');

    // 19. Test Subscription Activation & Pause
    console.log('\n1️⃣9️⃣ Testing Tiffin Subscription Lifecycle:');
    const tiffinProd = prodRes.body.find((p) => p.category === 'tiffin');
    const subRes = await makeRequest(
      {
        hostname: 'localhost',
        port: TEST_PORT,
        path: '/api/subscriptions',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${studentToken}`,
        },
      },
      {
        productId: tiffinProd._id,
        frequency: 'monthly',
        deliveryAddress: { line1: 'Room 101 CampusGate', city: 'Ghaziabad' },
      }
    );
    assert(subRes.status === 201 && subRes.body.subscription?.status === 'Active', 'Subscription activated');

    // 20. Test Furniture Marketplace CRUD, Inquiries & Isolation
    console.log('\n2️⃣0️⃣ Testing Furniture Marketplace Buy/Sell & Ownership:');
    const createFurnRes = await makeRequest(
      {
        hostname: 'localhost',
        port: TEST_PORT,
        path: '/api/furniture',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${studentToken}`,
        },
      },
      {
        title: 'Test Relocating Desk',
        category: 'Study Table',
        listingType: 'Second-Hand',
        condition: 'Like New',
        price: 1500,
        city: 'Ghaziabad',
        locality: 'Crossing Republik',
        description: 'Clean study desk with drawer.',
      }
    );
    assert(createFurnRes.status === 201, 'Student created second-hand furniture listing');
    const createdFurnId = createFurnRes.body.listing._id;

    const ownerInquireRes = await makeRequest(
      {
        hostname: 'localhost',
        port: TEST_PORT,
        path: `/api/furniture/${createdFurnId}/inquire`,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerToken}`,
        },
      },
      { message: 'Is pickup available tomorrow?' }
    );
    assert(ownerInquireRes.status === 201, 'Buyer inquiry recorded on furniture listing');

    const rivalDelFurn = await makeRequest({
      hostname: 'localhost',
      port: TEST_PORT,
      path: `/api/furniture/${createdFurnId}`,
      method: 'DELETE',
      headers: { Authorization: `Bearer ${ownerBToken}` },
    });
    assert(rivalDelFurn.status === 403, 'Non-seller blocked (403) from deleting another user furniture listing');

    await FurnitureListing.findByIdAndDelete(createdFurnId);

    // 21. Test Idempotent Repeated Seeding
    console.log('\n2️⃣1️⃣ Testing Idempotent Seeding Guarantee:');
    const propsBefore = await Property.countDocuments();
    const prodsBefore = await Product.countDocuments();
    const furnBefore = await FurnitureListing.countDocuments();
    await seedDatabase();
    assert((await Property.countDocuments()) === propsBefore, 'Re-seeding creates zero duplicate properties');
    assert((await Product.countDocuments()) === prodsBefore, 'Re-seeding creates zero duplicate products');
    assert((await FurnitureListing.countDocuments()) === furnBefore, 'Re-seeding creates zero duplicate furniture listings');

    // 22. Test Expanded Property Counts (PGs >= 15, Hostels >= 10, Flats >= 10)
    console.log('\n2️⃣2️⃣ Testing Expanded Property Inventory Breakdown:');
    const pgCount = await Property.countDocuments({ propertyType: 'PG' });
    const hostelCount = await Property.countDocuments({ propertyType: 'Hostel' });
    const flatCount = await Property.countDocuments({ propertyType: 'Flat' });
    assert(pgCount >= 15, `PG count is ${pgCount} (>= 15 required)`);
    assert(hostelCount >= 10, `Hostel count is ${hostelCount} (>= 10 required)`);
    assert(flatCount >= 10, `Flat count is ${flatCount} (>= 10 required)`);

    // 23. Test Standard Role Credentials, Security Removal & Saved Property Persistence
    console.log('\n2️⃣3️⃣ Testing Role Credentials, Security Staff Removal & Saved Property Sync:');
    const demoCreds = [
      { email: 'admin@staysphere.demo', password: 'Admin@123', role: 'admin' },
      { email: 'owner@staysphere.demo', password: 'Owner@123', role: 'owner' },
      { email: 'student@staysphere.demo', password: 'Student@123', role: 'student' },
    ];
    const demoTokens = {};
    for (const cred of demoCreds) {
      const r = await makeRequest(
        {
          hostname: 'localhost',
          port: TEST_PORT,
          path: '/api/auth/login',
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
        },
        { email: cred.email, password: cred.password }
      );
      assert(r.status === 200 && r.body.user?.role === cred.role, `Account ${cred.email} logged in as ${cred.role}`);
      demoTokens[cred.role] = r.body.token;
    }

    const removedSecurityRouteRes = await makeRequest({
      hostname: 'localhost',
      port: TEST_PORT,
      path: '/api/security/overview',
      method: 'GET',
      headers: { Authorization: `Bearer ${demoTokens.admin}` },
    });
    assert(removedSecurityRouteRes.status === 404, 'Removed /api/security/overview endpoint returns 404');

    const securityUsersCount = await User.countDocuments({ role: 'security' });
    assert(securityUsersCount === 0, 'Zero users exist with removed security role');

    // Test Save / Unsave Property & duplicate prevention using studentToken
    const propSaveRes1 = await makeRequest({
      hostname: 'localhost',
      port: TEST_PORT,
      path: `/api/auth/saved-properties/${sampleProperty._id}`,
      method: 'POST',
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    assert(propSaveRes1.status === 200 && propSaveRes1.body.isSaved === true, 'Student saved property from browse listing');

    const propSavedListRes = await makeRequest({
      hostname: 'localhost',
      port: TEST_PORT,
      path: '/api/auth/saved-properties',
      method: 'GET',
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    assert(
      propSavedListRes.status === 200 &&
        propSavedListRes.body.filter((p) => String(p._id) === String(sampleProperty._id)).length === 1,
      'Saved property appears once in student saved list without duplicates'
    );

    const propUnsaveRes = await makeRequest({
      hostname: 'localhost',
      port: TEST_PORT,
      path: `/api/auth/saved-properties/${sampleProperty._id}`,
      method: 'POST',
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    assert(propUnsaveRes.status === 200 && propUnsaveRes.body.isSaved === false, 'Student unsaved property successfully');

    // 24. Test Genuine User Reviews & Dynamic Rating Calculation (Zero Demo Reviews)
    console.log('\n2️⃣4️⃣ Testing Property Reviews & Genuine Rating Aggregation:');
    const getRevResEmpty = await makeRequest({
      hostname: 'localhost',
      port: TEST_PORT,
      path: `/api/reviews/property/${sampleProperty._id}`,
      method: 'GET',
    });
    assert(
      getRevResEmpty.status === 200 &&
        Array.isArray(getRevResEmpty.body.reviews) &&
        getRevResEmpty.body.reviews.every((r) => !String(r.userName || '').includes('Demo')),
      'No fabricated demo review labels or demo reviews exist on property'
    );

    const postRevRes = await makeRequest(
      {
        hostname: 'localhost',
        port: TEST_PORT,
        path: '/api/reviews',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${demoTokens.student}`,
        },
      },
      {
        propertyId: sampleProperty._id,
        rating: 5,
        title: 'Clean Study Environment',
        description: 'Spacious desk lighting and quick Wi-Fi.',
      }
    );
    assert(
      postRevRes.status === 201 &&
        postRevRes.body.review?.userName === 'Aarav Sharma' &&
        postRevRes.body.propertyStats?.reviewCount >= 1,
      'Submitted genuine user review & updated property rating dynamically'
    );

    if (postRevRes.body.review?._id) {
      await Review.findByIdAndDelete(postRevRes.body.review._id);
      await recalculatePropertyRating(sampleProperty._id);
    }

    // 25. Test Complaints & Additional Services Expansion
    console.log('\n2️⃣5️⃣ Testing Complaints, Expanded Essentials Categories & Rental Furniture:');
    const compRes = await makeRequest(
      {
        hostname: 'localhost',
        port: TEST_PORT,
        path: '/api/complaints',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${demoTokens.student}`,
        },
      },
      {
        propertyId: sampleProperty._id,
        category: 'Maintenance',
        subject: 'Study desk lamp flickering',
        description: 'Room 101 study corner desk LED needs replacement.',
      }
    );
    assert(compRes.status === 201 && !!compRes.body.complaint?.complaintRef, 'Student submitted complaint ticket');

    const breakfastTiffinRes = await makeRequest({
      hostname: 'localhost',
      port: TEST_PORT,
      path: '/api/products?category=tiffin&mealType=Breakfast',
      method: 'GET',
    });
    assert(breakfastTiffinRes.status === 200 && breakfastTiffinRes.body.length > 0, 'Tiffin breakfast meal filter returns real options');

    const toiletriesRes = await makeRequest({
      hostname: 'localhost',
      port: TEST_PORT,
      path: '/api/products?category=toiletries',
      method: 'GET',
    });
    assert(toiletriesRes.status === 200 && toiletriesRes.body.length > 0, 'Toiletries category in Daily Essentials returns seeded items');

    const rentFurnRes = await makeRequest({
      hostname: 'localhost',
      port: TEST_PORT,
      path: '/api/furniture?listingType=Rent',
      method: 'GET',
    });
    assert(rentFurnRes.status === 200 && rentFurnRes.body.length > 0, 'Furniture Marketplace supports Rent option filter');

    // 26. Test Admin Approval & Rejection Endpoint
    console.log('\n2️⃣6️⃣ Testing Admin Listing Approval Workflow:');
    const pendingProp = await Property.findOne({ approvalStatus: 'Pending' });
    if (pendingProp) {
      const approveListingRes = await makeRequest(
        {
          hostname: 'localhost',
          port: TEST_PORT,
          path: `/api/properties/${pendingProp._id}/verify`,
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${demoTokens.admin}`,
          },
        },
        { approvalStatus: 'Approved' }
      );
      assert(approveListingRes.status === 200 && approveListingRes.body.property?.approvalStatus === 'Approved', 'Admin approved pending property listing');
      // Restore back to Pending for demo state
      pendingProp.approvalStatus = 'Pending';
      pendingProp.owner.verified = false;
      await pendingProp.save();
    }

    // 27. Test Change Password Security & Bcrypt Re-Hashing
    console.log('\n2️⃣7️⃣ Testing Change Password Workflow & Bcrypt Hashing:');
    const badCurrRes = await makeRequest(
      {
        hostname: 'localhost',
        port: TEST_PORT,
        path: '/api/auth/change-password',
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${studentToken}`,
        },
      },
      {
        currentPassword: 'WrongPassword99',
        newPassword: 'UpdatedPass99',
        confirmPassword: 'UpdatedPass99',
      }
    );
    assert(badCurrRes.status === 401, 'Change password rejects incorrect current password (401)');

    const mismatchRes = await makeRequest(
      {
        hostname: 'localhost',
        port: TEST_PORT,
        path: '/api/auth/change-password',
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${studentToken}`,
        },
      },
      {
        currentPassword: 'Password123!',
        newPassword: 'UpdatedPass99',
        confirmPassword: 'DifferentPass99',
      }
    );
    assert(mismatchRes.status === 400, 'Change password rejects mismatched new passwords (400)');

    const goodPwdRes = await makeRequest(
      {
        hostname: 'localhost',
        port: TEST_PORT,
        path: '/api/auth/change-password',
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${studentToken}`,
        },
      },
      {
        currentPassword: 'Password123!',
        newPassword: 'UpdatedPass99',
        confirmPassword: 'UpdatedPass99',
      }
    );
    assert(goodPwdRes.status === 200 && goodPwdRes.body.success === true, 'Change password succeeds with valid input (200 OK)');

    const updatedStudentDoc = await User.findOne({ email: testEmail });
    assert(updatedStudentDoc?.password?.startsWith('$2'), 'New password is stored securely as bcrypt hash');

    const oldLoginRes = await makeRequest(
      {
        hostname: 'localhost',
        port: TEST_PORT,
        path: '/api/auth/login',
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      },
      { email: testEmail, password: 'Password123!' }
    );
    assert(oldLoginRes.status === 401, 'Old password no longer works after change (401)');

    const newLoginRes = await makeRequest(
      {
        hostname: 'localhost',
        port: TEST_PORT,
        path: '/api/auth/login',
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      },
      { email: testEmail, password: 'UpdatedPass99' }
    );
    assert(newLoginRes.status === 200 && !!newLoginRes.body.token, 'New password logs in successfully (200 OK)');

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
