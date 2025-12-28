import { Prisma } from '../../../prisma/generated';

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
