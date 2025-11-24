import { Prisma } from '@prisma/client';

export type StaffWithRole = Prisma.StaffGetPayload<{
  include: {
    role: {
      include: {
        permissions: {
          include: {
            permission: true;
          };
        };
      };
    };
  };
}>;
