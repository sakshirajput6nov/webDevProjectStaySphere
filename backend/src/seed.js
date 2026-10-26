import User from './models/User.js';
import Property from './models/Property.js';
import Booking from './models/Booking.js';
import { PROPERTIES_DATA } from './data/propertiesData.js';

export const seedDatabase = async () => {
  try {
    const defaultUsers = [
      {
        name: 'Aarav Sharma',
        email: 'student@staysphere.com',
        password: 'Student123!',
        role: 'student',
        phone: '+91 98765 43210',
        college: 'Delhi Technological University',
      },
      {
        name: 'Vikram Malhotra',
        email: 'owner@staysphere.com',
        password: 'Owner123!',
        role: 'owner',
        phone: '+91 91234 56789',
        company: 'Skyline Residencies',
      },
      {
        name: 'StaySphere Administrator',
        email: 'admin@staysphere.com',
        password: 'Admin123!',
        role: 'admin',
        phone: '+91 88888 77777',
      },
    ];

    for (const u of defaultUsers) {
      const exists = await User.findOne({ email: u.email });
      if (!exists) {
        await User.create(u);
      }
    }
    console.log('✅ Default users verified (student, owner, admin).');

    // Retrieve default owner to link listings
    const ownerUser = await User.findOne({ email: 'owner@staysphere.com' });

    // Clean up any legacy properties without standard 'id' field
    await Property.deleteMany({ id: { $exists: false } });

    // Upsert all properties idempotently by id
    console.log(`🌱 Seeding/updating ${PROPERTIES_DATA.length} StaySphere properties & 360 tours...`);
    for (const prop of PROPERTIES_DATA) {
      const updateData = {
        ...prop,
      };
      if (ownerUser && (!prop.owner || !prop.owner.userId)) {
        updateData.owner = {
          ...(prop.owner || {}),
          userId: ownerUser._id,
        };
      }

      await Property.findOneAndUpdate(
        { id: prop.id },
        { $set: updateData },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
    }

    const totalCount = await Property.countDocuments();
    console.log(`✅ Idempotent seeding complete: ${totalCount} verified properties ready in MongoDB.`);
  } catch (err) {
    console.error('Seeding notice:', err.message);
  }
};
