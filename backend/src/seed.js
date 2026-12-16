import mongoose from 'mongoose';
import User from './models/User.js';
import Property from './models/Property.js';
import Booking from './models/Booking.js';
import Visit from './models/Visit.js';
import Review from './models/Review.js';
import Complaint from './models/Complaint.js';
import Product from './models/Product.js';
import FurnitureListing from './models/FurnitureListing.js';
import { PROPERTIES_DATA } from './data/propertiesData.js';
import { PRODUCTS_DATA, FURNITURE_DATA } from './data/marketplaceData.js';

export const seedDatabase = async () => {
  try {
    // Clean up removed Security Staff role & gate incidents collections from any prior run
    await User.deleteMany({ role: 'security' });
    if (mongoose.connection.db) {
      await mongoose.connection.db.dropCollection('securityincidents').catch(() => {});
    }

    // 1. Seed standard role accounts idempotently
    const defaultUsers = [
      {
        name: 'StaySphere Admin',
        email: 'admin@staysphere.demo',
        password: 'Admin@123',
        role: 'admin',
        phone: '+91 90000 10001',
        avatar: '/images/avatars/avatar-5.jpg',
      },
      {
        name: 'Vikram Malhotra',
        email: 'owner@staysphere.demo',
        password: 'Owner@123',
        role: 'owner',
        phone: '+91 91234 56789',
        company: 'Skyline Residencies & Hostels',
        avatar: '/images/avatars/avatar-3.jpg',
      },
      {
        name: 'Aarav Sharma',
        email: 'student@staysphere.demo',
        password: 'Student@123',
        role: 'student',
        phone: '+91 98765 43210',
        college: 'ABES Engineering College / DTU',
        avatar: '/images/avatars/avatar-1.jpg',
      },
      {
        name: 'Aarav Sharma',
        email: 'student@staysphere.com',
        password: 'Student123!',
        role: 'student',
        phone: '+91 98765 43210',
        college: 'Delhi Technological University',
        avatar: '/images/avatars/avatar-1.jpg',
      },
      {
        name: 'Vikram Malhotra',
        email: 'owner@staysphere.com',
        password: 'Owner123!',
        role: 'owner',
        phone: '+91 91234 56789',
        company: 'Skyline Residencies',
        avatar: '/images/avatars/avatar-3.jpg',
      },
      {
        name: 'Annapurna Fresh & Co.',
        email: 'vendor@staysphere.com',
        password: 'Vendor123!',
        role: 'vendor',
        phone: '+91 97654 32109',
        businessName: 'StaySphere Fresh & Tiffin Hub',
        vendorType: 'multi',
        serviceCity: 'All Cities',
        avatar: '/images/avatars/avatar-4.jpg',
      },
      {
        name: 'StaySphere Administrator',
        email: 'admin@staysphere.com',
        password: 'Admin123!',
        role: 'admin',
        phone: '+91 88888 77777',
        avatar: '/images/avatars/avatar-5.jpg',
      },
    ];

    let createdStudentAccount = false;
    for (const u of defaultUsers) {
      const existing = await User.findOne({ email: u.email });
      if (!existing) {
        await User.create(u);
        if (u.email === 'student@staysphere.demo') createdStudentAccount = true;
      } else if (existing.name !== u.name && /\bDemo\b/i.test(existing.name)) {
        existing.name = u.name;
        await existing.save();
      }
    }

    const ownerDemoUser = await User.findOne({ email: 'owner@staysphere.demo' });
    const ownerLegacyUser = await User.findOne({ email: 'owner@staysphere.com' });
    const studentDemoUser = await User.findOne({ email: 'student@staysphere.demo' });
    const vendorUser = await User.findOne({ email: 'vendor@staysphere.com' });

    // Clean up any legacy properties without standard 'id' field
    await Property.deleteMany({ id: { $exists: false } });

    // 2. Upsert all properties idempotently by id without overwriting genuine user review metrics
    for (const prop of PROPERTIES_DATA) {
      const { rating: _ignoredRating, reviewCount: _ignoredCount, ...updateData } = prop;
      const prefersDemoOwner = prop.owner?.email === 'owner@staysphere.demo';
      const resolvedOwnerUser = prefersDemoOwner ? ownerDemoUser : ownerLegacyUser;
      if (resolvedOwnerUser && (!prop.owner || !prop.owner.userId)) {
        updateData.owner = {
          ...(prop.owner || {}),
          userId: resolvedOwnerUser._id,
        };
      }

      await Property.findOneAndUpdate(
        { id: prop.id },
        { $set: updateData },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
    }

    const allProperties = await Property.find().sort({ createdAt: 1 });

    // Only pre-populate savedProperties once when the student account is first created
    if (createdStudentAccount && studentDemoUser && allProperties.length > 1) {
      studentDemoUser.savedProperties = [allProperties[0]._id, allProperties[allProperties.length - 1]._id];
      await studentDemoUser.save();
    }

    // 3. Remove any legacy demo/unattributed/test-artifact reviews and sync Property ratings strictly from genuine reviews
    await Review.deleteMany({
      $or: [
        { isDemo: true },
        { userId: { $exists: false } },
        { userId: null },
        { userName: /\bDemo\b/i },
        { title: 'Verified Student Review', description: 'Clean study room and smooth biometric access.' },
        { title: 'Clean Study Environment', description: 'Spacious desk lighting and quick Wi-Fi.' },
      ],
    });
    await Property.updateMany({}, { $set: { rating: 0, reviewCount: 0 } });
    const realReviewStats = await Review.aggregate([
      { $match: { userId: { $exists: true, $ne: null } } },
      { $group: { _id: '$propertyId', avg: { $avg: '$rating' }, cnt: { $sum: 1 } } },
    ]);
    for (const g of realReviewStats) {
      await Property.findByIdAndUpdate(g._id, {
        rating: Number(g.avg.toFixed(1)),
        reviewCount: g.cnt,
      });
    }

    // 4. Seed realistic Visits idempotently (outside test mode or when empty)
    if ((await Visit.countDocuments()) === 0 && allProperties.length >= 3 && studentDemoUser) {
      const todayStr = new Date().toISOString().split('T')[0];
      const tomorrowStr = new Date(Date.now() + 86400000).toISOString().split('T')[0];
      await Visit.insertMany([
        {
          propertyId: allProperties[0]._id,
          propertyTitle: allProperties[0].title,
          propertyAddress: `${allProperties[0].address?.street}, ${allProperties[0].address?.city}`,
          userId: studentDemoUser._id,
          visitorName: 'Aarav Sharma',
          visitorPhone: '+91 98765 43210',
          visitDate: todayStr,
          timeSlot: '11:00 AM - 12:00 PM',
          purpose: 'Room & 360° Verification Walkthrough',
          status: 'Confirmed',
        },
        {
          propertyId: allProperties[1]._id,
          propertyTitle: allProperties[1].title,
          propertyAddress: `${allProperties[1].address?.street}, ${allProperties[1].address?.city}`,
          userId: studentDemoUser._id,
          visitorName: 'Aarav Sharma',
          visitorPhone: '+91 98765 43210',
          visitDate: tomorrowStr,
          timeSlot: '04:00 PM - 05:00 PM',
          purpose: 'Follow-up Bed Selection',
          status: 'Confirmed',
        },
      ]);
    }

    // 5. Seed initial Bookings outside test mode so test suite stays isolated
    if (process.env.NODE_ENV !== 'test' && (await Booking.countDocuments()) === 0 && studentDemoUser) {
      const demoOwnerProp = allProperties.find((p) => p.owner?.email === 'owner@staysphere.demo') || allProperties[0];
      const r0 = demoOwnerProp?.rooms?.[0];
      const b0 = r0?.beds?.[0];
      if (demoOwnerProp && r0 && b0) {
        await Booking.create([
          {
            propertyId: demoOwnerProp._id,
            propertyTitle: demoOwnerProp.title,
            propertyAddress: `${demoOwnerProp.address?.street}, ${demoOwnerProp.address?.city}`,
            roomId: r0.roomId,
            roomNumber: r0.roomNumber,
            bedId: b0.bedId,
            bedNumber: b0.bedNumber,
            userId: studentDemoUser._id,
            studentName: studentDemoUser.name,
            studentEmail: studentDemoUser.email,
            studentPhone: studentDemoUser.phone,
            startDate: new Date(Date.now() + 86400000 * 3),
            endDate: new Date(Date.now() + 86400000 * 183),
            durationMonths: 6,
            monthlyRent: r0.rentPerBed,
            securityDeposit: demoOwnerProp.pricing?.securityDeposit || r0.rentPerBed,
            maintenanceFee: demoOwnerProp.pricing?.maintenanceFee || 1000,
            totalPaid: r0.rentPerBed + (demoOwnerProp.pricing?.securityDeposit || r0.rentPerBed) + 1000,
            collegeOrCompany: studentDemoUser.college,
            status: 'Confirmed',
            bookingReference: 'STAY-RES001',
          },
          {
            propertyId: demoOwnerProp._id,
            propertyTitle: demoOwnerProp.title,
            propertyAddress: `${demoOwnerProp.address?.street}, ${demoOwnerProp.address?.city}`,
            roomId: r0.roomId,
            roomNumber: r0.roomNumber,
            bedId: r0.beds?.[1]?.bedId || 'bed-demo-2',
            bedNumber: r0.beds?.[1]?.bedNumber || 'Bed B',
            userId: studentDemoUser._id,
            studentName: 'Priya Nair',
            studentEmail: 'priya.nair@staysphere.com',
            studentPhone: '+91 98111 45678',
            startDate: new Date(Date.now() + 86400000 * 10),
            endDate: new Date(Date.now() + 86400000 * 190),
            durationMonths: 6,
            monthlyRent: r0.rentPerBed,
            securityDeposit: demoOwnerProp.pricing?.securityDeposit || r0.rentPerBed,
            maintenanceFee: 1000,
            totalPaid: r0.rentPerBed * 2 + 1000,
            collegeOrCompany: 'Amity University',
            status: 'Pending',
            bookingReference: 'STAY-RES002',
          },
        ]);
      }
    }

    // 6. Seed Complaints idempotently
    if ((await Complaint.countDocuments()) === 0 && studentDemoUser && allProperties.length > 0) {
      await Complaint.insertMany([
        {
          complaintRef: 'CMP-100101',
          userId: studentDemoUser._id,
          reporterName: studentDemoUser.name,
          reporterRole: 'student',
          propertyId: allProperties[0]._id,
          propertyTitle: allProperties[0].title,
          category: 'Maintenance',
          subject: 'Wi-Fi router speed drop on 2nd floor',
          description: 'Evening ping spikes during online coding assessment between 8 PM and 9:30 PM.',
          status: 'In Progress',
          adminNote: 'Assigned ISP technician visit scheduled tomorrow at 11 AM.',
        },
        {
          complaintRef: 'CMP-100102',
          userId: studentDemoUser._id,
          reporterName: 'Riya Gupta',
          reporterRole: 'student',
          propertyId: allProperties[1]?._id || allProperties[0]._id,
          propertyTitle: allProperties[1]?.title || allProperties[0].title,
          category: 'Food & Mess',
          subject: 'Need earlier breakfast window during exams',
          description: 'Requesting 7:00 AM tiffin dispatch starting next Monday for exam weeks.',
          status: 'Open',
        },
      ]);
    }

    // Clean up malformed/legacy product records missing required name or image fields
    await Product.deleteMany({
      $or: [
        { name: { $exists: false } },
        { name: null },
        { name: '' },
        { image: { $exists: false } },
        { image: null },
        { image: '' },
      ],
    });

    // 7. Seed/update Daily Essentials, Tiffin & Pre-Cut Products idempotently
    for (const prod of PRODUCTS_DATA) {
      await Product.replaceOne(
        { id: prod.id },
        {
          ...prod,
          vendor: {
            userId: vendorUser?._id,
            businessName: vendorUser?.businessName || 'StaySphere Fresh & Tiffin Hub',
            city: prod.city || 'All Cities',
            phone: vendorUser?.phone || '+91 97654 32109',
          },
        },
        { upsert: true }
      );
    }

    // 8. Seed/update Furniture Marketplace listings idempotently
    for (const furn of FURNITURE_DATA) {
      const sellerUser = furn.listingType === 'New' || furn.listingType === 'Rent' ? vendorUser : studentDemoUser;
      await FurnitureListing.findOneAndUpdate(
        { id: furn.id },
        {
          $set: {
            ...furn,
            seller: {
              userId: sellerUser?._id || ownerDemoUser?._id,
              name:
                furn.listingType === 'New' || furn.listingType === 'Rent'
                  ? vendorUser?.businessName || 'StaySphere Fresh & Tiffin Hub'
                  : sellerUser?.name || 'Aarav Sharma',
              role: sellerUser?.role || 'student',
              phone: sellerUser?.phone || '+91 98765 43210',
              email: sellerUser?.email || 'student@staysphere.demo',
            },
          },
        },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
    }

    const totalProps = await Property.countDocuments();
    const totalProds = await Product.countDocuments();
    const totalFurn = await FurnitureListing.countDocuments();
    console.log(
      `✅ Idempotent seeding complete: ${totalProps} properties, ${totalProds} products, ${totalFurn} furniture listings ready.`
    );
  } catch (err) {
    console.error('Seeding notice:', err.message);
  }
};
