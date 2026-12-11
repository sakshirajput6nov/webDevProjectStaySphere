import User from './models/User.js';
import Property from './models/Property.js';
import Booking from './models/Booking.js';
import Visit from './models/Visit.js';
import Review from './models/Review.js';
import Complaint from './models/Complaint.js';
import SecurityIncident from './models/SecurityIncident.js';
import Product from './models/Product.js';
import FurnitureListing from './models/FurnitureListing.js';
import { PROPERTIES_DATA } from './data/propertiesData.js';
import { PRODUCTS_DATA, FURNITURE_DATA } from './data/marketplaceData.js';

const DEMO_REVIEW_TEMPLATES = [
  {
    userName: 'Ananya Verma',
    userAvatar: '/images/avatars/avatar-2.jpg',
    rating: 5,
    title: 'Clean rooms & super fast Wi-Fi for online classes',
    description:
      'Moved here at the start of semester. Housekeeping comes daily, biometric gate feels safe even after late labs, and zero brokerage saved me a lot.',
  },
  {
    userName: 'Rohan Deshmukh',
    userAvatar: '/images/avatars/avatar-1.jpg',
    rating: 4,
    title: 'True to 360 tour — honest pricing and responsive host',
    description:
      'Used the 360 virtual tour before arriving and the bed space matched what I saw online. Good mess meals and easy metro connectivity.',
  },
  {
    userName: 'Siddharth Nair',
    userAvatar: '/images/avatars/avatar-3.jpg',
    rating: 5,
    title: 'Great student crowd & quiet study atmosphere',
    description:
      'Security guard at reception verifies all visitors properly and laundry turn-around is prompt. Strongly recommended for freshers.',
  },
];

export const seedDatabase = async () => {
  try {
    // 1. Seed Demo Credentials (local development/testing only) + preserve legacy test accounts
    const defaultUsers = [
      {
        name: 'StaySphere Demo Admin',
        email: 'admin@staysphere.demo',
        password: 'Admin@123',
        role: 'admin',
        phone: '+91 90000 10001',
        avatar: '/images/avatars/avatar-5.jpg',
      },
      {
        name: 'Vikram Malhotra (Owner Demo)',
        email: 'owner@staysphere.demo',
        password: 'Owner@123',
        role: 'owner',
        phone: '+91 91234 56789',
        company: 'Skyline Residencies & Hostels',
        avatar: '/images/avatars/avatar-3.jpg',
      },
      {
        name: 'Aarav Sharma (Student Demo)',
        email: 'student@staysphere.demo',
        password: 'Student@123',
        role: 'student',
        phone: '+91 98765 43210',
        college: 'ABES Engineering College / DTU',
        avatar: '/images/avatars/avatar-1.jpg',
      },
      {
        name: 'Rajesh Singh (Chief Security Officer)',
        email: 'security@staysphere.demo',
        password: 'Security@123',
        role: 'security',
        phone: '+91 98111 22334',
        company: 'StaySphere Gate Patrol Unit',
        avatar: '/images/avatars/avatar-5.jpg',
      },
      // Legacy accounts preserved for backwards compatibility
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

    for (const u of defaultUsers) {
      const exists = await User.findOne({ email: u.email });
      if (!exists) {
        await User.create(u);
      }
    }

    const ownerDemoUser = await User.findOne({ email: 'owner@staysphere.demo' });
    const ownerLegacyUser = await User.findOne({ email: 'owner@staysphere.com' });
    const studentDemoUser = await User.findOne({ email: 'student@staysphere.demo' });
    const securityDemoUser = await User.findOne({ email: 'security@staysphere.demo' });
    const vendorUser = await User.findOne({ email: 'vendor@staysphere.com' });

    // Clean up any legacy properties without standard 'id' field
    await Property.deleteMany({ id: { $exists: false } });

    // 2. Upsert all properties idempotently by id
    for (const prop of PROPERTIES_DATA) {
      const updateData = { ...prop };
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

    // Assign monitored properties to Security Personnel demo user
    if (securityDemoUser && allProperties.length > 0 && (!securityDemoUser.assignedProperties || securityDemoUser.assignedProperties.length === 0)) {
      securityDemoUser.assignedProperties = allProperties.slice(0, 8).map((p) => p._id);
      await securityDemoUser.save();
    }

    // Add initial favourite property for student@staysphere.demo
    if (studentDemoUser && allProperties.length > 1 && (!studentDemoUser.savedProperties || studentDemoUser.savedProperties.length === 0)) {
      studentDemoUser.savedProperties = [allProperties[0]._id, allProperties[allProperties.length - 1]._id];
      await studentDemoUser.save();
    }

    // 3. Seed Demo Reviews idempotently and keep Property ratings accurate
    const existingDemoReviewCount = await Review.countDocuments({ isDemo: true });
    if (existingDemoReviewCount === 0 && allProperties.length > 0) {
      const bulkReviews = [];
      allProperties.forEach((prop, idx) => {
        DEMO_REVIEW_TEMPLATES.forEach((tpl, rIdx) => {
          bulkReviews.push({
            propertyId: prop._id,
            userName: tpl.userName,
            userAvatar: tpl.userAvatar,
            rating: rIdx === 1 && idx % 3 === 0 ? 4 : rIdx === 1 ? 5 : tpl.rating,
            title: tpl.title,
            description: `${tpl.description} (${prop.title})`,
            reviewDate: new Date(Date.now() - (idx + rIdx + 1) * 86400000 * 3),
            isDemo: true,
          });
        });
      });
      await Review.insertMany(bulkReviews);

      const grouped = await Review.aggregate([
        { $group: { _id: '$propertyId', avg: { $avg: '$rating' }, cnt: { $sum: 1 } } },
      ]);
      for (const g of grouped) {
        await Property.findByIdAndUpdate(g._id, {
          rating: Number(g.avg.toFixed(1)),
          reviewCount: g.cnt,
        });
      }
    }

    // 4. Seed realistic demo Visits (Security gate workflow + Student upcoming visits)
    if ((await Visit.countDocuments()) === 0 && allProperties.length >= 4 && studentDemoUser) {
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
          verificationStatus: 'Pending',
          gateStatus: 'Expected',
          status: 'Confirmed',
        },
        {
          propertyId: allProperties[1]._id,
          propertyTitle: allProperties[1].title,
          propertyAddress: `${allProperties[1].address?.street}, ${allProperties[1].address?.city}`,
          userId: studentDemoUser._id,
          visitorName: 'Neha Kapoor',
          visitorPhone: '+91 98220 44112',
          visitDate: todayStr,
          timeSlot: '02:00 PM - 03:00 PM',
          purpose: 'Parent Inspection & Mess Tasting',
          verificationStatus: 'Verified',
          gateStatus: 'Checked In',
          checkInTime: new Date(Date.now() - 45 * 60000),
          status: 'Confirmed',
        },
        {
          propertyId: allProperties[2]._id,
          propertyTitle: allProperties[2].title,
          propertyAddress: `${allProperties[2].address?.street}, ${allProperties[2].address?.city}`,
          userId: studentDemoUser._id,
          visitorName: 'Karan Verma',
          visitorPhone: '+91 97111 88442',
          visitDate: todayStr,
          timeSlot: '09:30 AM - 10:30 AM',
          purpose: 'Hostel Bed Inspection',
          verificationStatus: 'Verified',
          gateStatus: 'Checked Out',
          checkInTime: new Date(Date.now() - 3 * 3600000),
          checkOutTime: new Date(Date.now() - 2 * 3600000),
          status: 'Completed',
        },
        {
          propertyId: allProperties[0]._id,
          propertyTitle: allProperties[0].title,
          propertyAddress: `${allProperties[0].address?.street}, ${allProperties[0].address?.city}`,
          userId: studentDemoUser._id,
          visitorName: 'Aarav Sharma',
          visitorPhone: '+91 98765 43210',
          visitDate: tomorrowStr,
          timeSlot: '04:00 PM - 05:00 PM',
          purpose: 'Follow-up Bed Selection',
          verificationStatus: 'Pending',
          gateStatus: 'Expected',
          status: 'Confirmed',
        },
      ]);
    }

    // 5. Seed realistic demo Bookings for student@staysphere.demo & owner@staysphere.demo (outside test mode so tests stay isolated)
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
            bookingReference: 'STAY-DEMO01',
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
            studentEmail: 'priya.demo@staysphere.demo',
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
            bookingReference: 'STAY-DEMO02',
          },
        ]);
      }
    }

    // 6. Seed demo Complaints & Security Incidents idempotently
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

    if ((await SecurityIncident.countDocuments()) === 0 && securityDemoUser && allProperties.length > 0) {
      await SecurityIncident.insertMany([
        {
          incidentRef: 'INC-200101',
          propertyId: allProperties[0]._id,
          propertyTitle: allProperties[0].title,
          reportedBy: securityDemoUser._id,
          reporterName: securityDemoUser.name,
          severity: 'Low',
          title: 'Main Gate Biometric Scanner Cleaned & Calibrated',
          description: 'Routine morning inspection found fingerprint glass smudged; cleaned and verified instant scan response.',
          locationGate: 'Main Gate A',
          status: 'Resolved',
          actionTaken: 'Cleaned scanner optics and tested resident entry cards.',
        },
        {
          incidentRef: 'INC-200102',
          propertyId: allProperties[1]?._id || allProperties[0]._id,
          propertyTitle: allProperties[1]?.title || allProperties[0].title,
          reportedBy: securityDemoUser._id,
          reporterName: securityDemoUser.name,
          severity: 'Medium',
          title: 'Unregistered Delivery Parcel Held at Security Desk',
          description: 'Courier arrived without resident OTP. Parcel logged in register and verified via resident phone call.',
          locationGate: 'Reception Parcel Counter',
          status: 'Open',
        },
      ]);
    }

    // 7. Seed/update Daily Essentials, Tiffin & Pre-Cut Products idempotently
    for (const prod of PRODUCTS_DATA) {
      await Product.findOneAndUpdate(
        { id: prod.id },
        {
          $set: {
            ...prod,
            vendor: {
              userId: vendorUser?._id,
              businessName: vendorUser?.businessName || 'StaySphere Fresh & Tiffin Hub',
              city: prod.city || 'All Cities',
              phone: vendorUser?.phone || '+91 97654 32109',
            },
          },
        },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
    }

    // 8. Seed/update Furniture Marketplace listings idempotently
    for (const furn of FURNITURE_DATA) {
      const sellerUser = furn.listingType === 'New' ? vendorUser : studentDemoUser;
      await FurnitureListing.findOneAndUpdate(
        { id: furn.id },
        {
          $set: {
            ...furn,
            seller: {
              userId: sellerUser?._id || ownerDemoUser?._id,
              name:
                furn.listingType === 'New'
                  ? vendorUser?.businessName || 'StaySphere Fresh & Tiffin Hub'
                  : 'Aarav Sharma (Student Demo)',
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
      `✅ Idempotent seeding complete: ${totalProps} properties, ${totalProds} products, ${totalFurn} furniture listings & 4 role demo accounts ready.`
    );
  } catch (err) {
    console.error('Seeding notice:', err.message);
  }
};
