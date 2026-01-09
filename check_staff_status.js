// Quick script to check and update staff status
// Run with: node check_staff_status.js

const { PrismaClient } = require('./shared-database/prisma/generated/client');

const prisma = new PrismaClient();

async function checkAndFixStaffStatus() {
  try {
    // Find all staff members
    const staff = await prisma.staff.findMany({
      select: {
        id: true,
        email: true,
        status: true,
        role: {
          select: {
            name: true,
            type: true,
          },
        },
      },
    });

    console.log('Current staff status:');
    staff.forEach((s) => {
      console.log(`- ${s.email}: ${s.status} (Role: ${s.role?.name || 'None'})`);
    });

    // Find Super Administrators with non-ACTIVE status
    const superAdmins = staff.filter(
      (s) =>
        s.role?.type === 'System' &&
        s.role?.name === 'Super Administrator' &&
        s.status !== 'ACTIVE',
    );

    if (superAdmins.length > 0) {
      console.log('\nFound Super Administrators with non-ACTIVE status:');
      superAdmins.forEach((s) => {
        console.log(`- ${s.email}: ${s.status}`);
      });

      // Update them to ACTIVE
      for (const admin of superAdmins) {
        await prisma.staff.update({
          where: { id: admin.id },
          data: { status: 'ACTIVE' },
        });
        console.log(`✓ Updated ${admin.email} to ACTIVE`);
      }
    } else {
      console.log('\nAll Super Administrators are already ACTIVE');
    }
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkAndFixStaffStatus();
