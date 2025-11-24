# Access Control System Design Document

## Executive Summary

This document outlines the architecture and operational logic for implementing a robust, scalable access control system for our financial. The system is designed around Role-Based Access Control (RBAC) with context-aware enforcement, automatic permission seeding, and comprehensive audit trails.

---

## Table of Contents

1. [System Overview](#system-overview)
2. [Core Architecture](#core-architecture)
3. [Permission Management](#permission-management)
4. [Role Management](#role-management)
5. [Security Layers](#security-layers)
6. [Permission Lifecycle](#permission-lifecycle)
7. [Implementation Workflow](#implementation-workflow)
8. [Best Practices](#best-practices)
9. [Compliance & Audit](#compliance--audit)
10. [Team Responsibilities](#team-responsibilities)

---

## 1. System Overview

### 1.1 What We're Building

A multi-layered access control system that:
- Controls who can access what resources
- Enforces separation of duties for system operations
- Provides comprehensive audit trails for compliance
- Scales across multiple teams and departments
- Maintains consistency across all environments

### 1.2 Key Principles

**Principle of Least Privilege**: Users receive only the minimum permissions necessary for their job function.

**Separation of Duties**: Critical operations (create vs approve) are split between different roles to prevent fraud.

**Defense in Depth**: Multiple security layers ensure that even if one layer fails, others provide protection.

**Explicit Over Implicit**: Permissions are clearly defined and assigned, never assumed or inherited automatically.

**Audit Everything**: Every access attempt and permission change is logged for compliance and security analysis.

---

## 2. Core Architecture

### 2.1 The Four-Layer Security Model

Our access control operates at four distinct layers:

```
┌─────────────────────────────────────────┐
│ Layer 1: Authentication                 │
│ "Who are you?"                          │
│ (Login, JWT tokens, 2FA)               │
└─────────────────────────────────────────┘
              ↓
┌─────────────────────────────────────────┐
│ Layer 2: Route-Level Authorization      │
│ "Can you access this endpoint?"         │
│ (Permission Guards)                     │
└─────────────────────────────────────────┘
              ↓
┌─────────────────────────────────────────┐
│ Layer 3: Resource-Level Authorization   │
│ "Can you access THIS specific item?"    │
│ (Ownership, Department, Context)        │
└─────────────────────────────────────────┘
              ↓
┌─────────────────────────────────────────┐
│ Layer 4: Business Logic Validation      │
│ "Can you perform THIS action NOW?"      │
│ (Approval workflows, Constraints. eg, multisig)       │
└─────────────────────────────────────────┘
```

**Example Flow**: Approving a Transaction

1. **Layer 1**: User logs in with valid credentials ✓
2. **Layer 2**: User has `transactions.approve` permission ✓
3. **Layer 3**: Transaction is in user's department AND user didn't create it ✓
4. **Layer 4**: Transaction amount is within user's approval limit ✓

### 2.2 Entity Relationships

```
┌──────────┐         ┌──────────┐         ┌──────────────┐
│  Staff   │────────>│   Role   │<────────│  Permission  │
└──────────┘  has a  └──────────┘  has    └──────────────┘
                                    many
     │                                          │
     │ creates/updates                          │ grants
     │                                          │ access to
     ↓                                          ↓
┌──────────┐                              ┌──────────┐
│   Role   │                              │Server/Sys│
└──────────┘                              └──────────┘
```

**Key Relationships**:

- **Staff → Role**: Each staff member has ONE role (assigned at a specific time, by a specific person)
- **Role → Permissions**: Each role has MANY permissions (many-to-many via junction table)
- **Permission → Resource**: Each permission controls access to a resource and action
- **Audit**: Every creation, update, and assignment is tracked with who/when/why

### 2.3 Data Model Overview

**Staff**
- Personal information
- Employment details
- Role assignment (roleId, roleAssignedAt, roleAssignedBy)
- Security settings
- Audit tracking (createdBy, updatedBy)

**Role**
- Name and description
- Type (System/Custom)
- Status (Active/Pending/Inactive)
- Audit tracking (createdBy, updatedBy, creator, updater)

**Permission**
- Display name (human-readable)
- Value (machine-readable: resource.action)
- Resource and action components
- Category and risk level
- Metadata for UI/compliance

**RoleOnPermission** (Junction Table)
- Links roles to permissions
- Tracks assignment timestamp
- Enables many-to-many relationship

---

## 3. Permission Management

### 3.1 What is a Permission?

A permission is a **granular access right** that allows a user to perform a specific action on a specific resource (endpoint/route/action).

**Anatomy of a Permission:**

```
Permission: "Approve Transactions"
├── ID: uuid
├── Name: "Approve Transactions" (human-readable)
├── Value: "transactions.approve" (machine-readable)
├── Resource: "transactions"
├── Action: "approve"
├── Description: "Allows approval of pending transactions"
├── Category: "Financial Operations"
├── Risk Level: "High"
└── Status: "Active"
```

### 3.2 Permission Naming Convention

**Format**: `resource.action[.scope]`

**Examples**:

| Permission | Meaning |
|-----------|---------|
| `transactions.create` | Can create new transactions |
| `transactions.read` | Can view transactions |
| `transactions.read.own` | Can only view own transactions |
| `transactions.read.department` | Can view department transactions |
| `transactions.read.all` | Can view all transactions |
| `transactions.update` | Can edit transactions |
| `transactions.delete` | Can delete transactions |
| `transactions.approve` | Can approve pending transactions |
| `reports.export` | Can export reports |
| `audit-logs.read` | Can view audit logs |
| `settings.update` | Can modify system settings |

**Naming Rules**:

1. Use lowercase with dots as separators
2. Start with resource name (plural form)
3. Follow with action verb
4. Add scope if multiple levels exist
5. Keep it clear and descriptive
6. Avoid abbreviations unless standard (e.g., CRUD)

### 3.3 Permission Granularity

**Goal**: Find the right balance between too few and too many permissions.

**Too Coarse**
```
- transactions.manage (does everything)
```
*Problem*: Can't separate who can create vs who can approve

**Too Fine**
```
- transactions.create.draft
- transactions.create.scheduled
- transactions.edit.draft
- transactions.edit.draft.own
- transactions.edit.draft.department
- transactions.view.draft
- transactions.view.draft.own
... (100+ permissions)
```
*Problem*: Overwhelming to manage, configure, and understand

**Just Right** ✅
```
- transactions.create
- transactions.read
- transactions.read.all (vs just own/department)
- transactions.update
- transactions.delete
- transactions.approve
- transactions.export
```
*Business logic handles state-specific rules (draft vs submitted)*

### 3.4 Permission Categories

Organize permissions into logical categories for better UI and understanding:

**Financial Operations**
- Transaction management
- Payment processing
- Invoice handling
- Budget approvals

**Staff Management**
- Create/update staff
- Assign roles
- Manage departments
- View staff records

**Access Control**
- Manage roles
- Manage permissions
- Assign permissions to roles
- View access logs

**Audit & Compliance**
- View audit logs
- Export audit reports
- Access compliance dashboards
- Generate regulatory reports

**System Administration**
- System settings
- Integration management
- Backup operations
- System health monitoring

**Reports & Analytics**
- View reports
- Create reports
- Export data
- Access analytics dashboards

### 3.5 Risk Levels

Each permission is assigned a risk level for compliance and audit purposes:

**Low Risk**
- Read-only operations
- Viewing public data
- Generating standard reports
- Example: `reports.view`, `transactions.read.own`

**Medium Risk**
- Create/update operations
- Department-level access
- Data exports
- Example: `transactions.create`, `reports.export`

**High Risk**
- Delete operations
- Approve/authorize actions
- System-wide access
- Settings changes
- Example: `transactions.approve`, `settings.update`, `staff.delete`

---

## 4. Role Management

### 4.1 What is a Role?

A role is a **named collection of permissions** that represents a job function or responsibility within the organization.

**Role Components:**

```
Role: "Finance Manager"
├── ID: uuid
├── Name: "Finance Manager"
├── Description: "Manages financial operations and approves transactions"
├── Type: "Custom" (or "System")
├── Status: "Active"
├── Permissions: [array of permissions]
├── Staff: [array of staff members with this role]
├── Created By: [staff who created it]
├── Updated By: [staff who last modified it]
└── Assignment Tracking: [who assigned, when]
```

### 4.2 Role Types

**System Roles** (Type: "System")
- Created during application bootstrap
- Cannot be deleted
- Can be modified with extreme caution
- Examples: "Super Administrator", "Auditor"
- Protected from accidental changes

**Custom Roles** (Type: "Custom")
- Created by administrators via UI/API
- Can be modified and deleted
- Tailored to organization's needs
- Examples: "Senior Accountant", "Regional Manager"
- Flexible and adaptable

### 4.3 Role Design Best Practices

**Design Roles Around Job Functions, Not People**

**Bad**: "Piniyini's Role", "Saha's Special Access"
**Good**: "Accounts Payable Clerk", "Finance Manager"

**Keep Roles Focused**

**Bad**: "Finance and HR Manager" (mixing unrelated functions)
**Good**: Separate "Finance Manager" and "HR Manager" roles

**Use Descriptive Names**

**Bad**: "Role A", "Level 3 User"
**Good**: "Transaction Approver", "Senior Accountant"

**Document Each Role**

Every role should have a clear description:
- What job function does it represent?
- What are the key responsibilities?
- What are the permission highlights?

### 4.4 Sample Role Hierarchy

```
┌────────────────────────────────────────────────────────┐
│              Super Administrator                        │
│  (All permissions - emergency access only)             │
└────────────────────────────────────────────────────────┘
                        │
        ┌───────────────┼───────────────┬───────────────┐
        │               │               │               │
┌───────────────┐ ┌──────────────┐ ┌─────────────┐ ┌──────────┐
│    Finance    │ │  Operations  │ │   Auditor   │ │    HR    │
│   Director    │ │   Manager    │ │             │ │ Manager  │
└───────────────┘ └──────────────┘ └─────────────┘ └──────────┘
        │               │               │               │
┌───────────────┐ ┌──────────────┐ ┌─────────────┐ ┌──────────┐
│    Finance    │ │  Department  │ │  Compliance │ │    HR    │
│   Manager     │ │  Supervisor  │ │   Officer   │ │  Staff   │
└───────────────┘ └──────────────┘ └─────────────┘ └──────────┘
        │               │
┌───────────────┐ ┌──────────────┐
│  Accountant   │ │    Staff     │
└───────────────┘ └──────────────┘
```

**Note**: This is organizational hierarchy, NOT permission inheritance. Each role has explicitly assigned permissions.

### 4.5 Example Roles and Their Permissions

**Super Administrator**
- ALL permissions (emergency access)
- Should rarely be used
- Every action heavily audited
- Typically only 1-3 people

**Finance Director**
```
- transactions.read.all
- transactions.approve (unlimited amount)
- reports.view
- reports.export
- audit-logs.read
- staff.read (finance department)
- budget.approve
```

**Finance Manager**
```
- transactions.read.department
- transactions.approve (up to $50,000)
- transactions.create
- reports.view
- staff.read (team only)
```

**Accountant**
```
- transactions.create
- transactions.read.own
- transactions.update (own drafts only)
- reports.view (limited)
```

**Auditor**
```
- audit-logs.read
- audit-logs.export
- transactions.read.all (read-only)
- reports.view
- compliance.view
Note: NO write/approve permissions (separation of duties)
```

---

## 5. Security Layers

### 5.1 Layer 1: Authentication

**Purpose**: Verify the identity of the user

**Implementation**:
- Username/email + password
- Two-factor authentication (2FA)
- JWT tokens for session management
- Token refresh mechanism
- Account lockout after failed attempts

**Not Part of This Document**: Authentication is handled separately

### 5.2 Layer 2: Route-Level Authorization (Permission Guards)

**Purpose**: Block access to entire endpoints based on permissions

**How It Works**:

```
User requests: POST /api/transactions/approve
                        ↓
┌────────────────────────────────────────────┐
│  Permission Guard                          │
│  Checks: Does user have                    │
│  "transactions.approve" permission?        │
└────────────────────────────────────────────┘
                        ↓
            Yes ✓              No ✗
             ↓                  ↓
        Allow Access        Return 403
        Continue to         Forbidden
        Controller          Log attempt
```

**Code Example (Conceptual)**:

```
@RequirePermissions('transactions.approve')
async approveTransaction(transactionId) {
  // If code reaches here, user has permission
  // Now check additional business rules...
}
```

**What Guards Check**:
1. Is user authenticated? (valid token)
2. Does user have an active role?
3. Does role include required permission(s)?
4. Is permission still active?

**What Guards DON'T Check**:
- Ownership (who created the resource)
- Resource-specific rules (amount limits, department)
- Business logic (approval workflows)
- Time-based constraints

**NOTE**: This can be add-ons later!

### 5.3 Layer 3: Resource-Level Authorization

**Purpose**: Verify access to specific resources based on context

**Factors Considered**:

**Ownership**
- Did this user create the resource?
- Rule: User cannot approve own transactions (separation of duties)

**Department/Team**
- Is the resource in user's department?
- Rule: Manager can only see transactions in their department

**Data Scope**
- Permission: `transactions.read.own` → See only your transactions
- Permission: `transactions.read.department` → See department transactions
- Permission: `transactions.read.all` → See all transactions

**Resource State**
- Draft transactions: Creator can edit
- Submitted transactions: Only approvers can access
- Approved transactions: Read-only for everyone except auditors

**Implementation Pattern**:

```
Service Layer:

async getTransaction(transactionId, currentUser) {
  // Fetch transaction
  const transaction = await findTransaction(transactionId);
  
  // Check ownership/scope
  if (currentUser.hasPermission('transactions.read.all')) {
    return transaction; // Can see everything
  }
  
  if (currentUser.hasPermission('transactions.read.department')) {
    if (transaction.department === currentUser.department) {
      return transaction; // Same department
    }
  }
  
  if (currentUser.hasPermission('transactions.read.own')) {
    if (transaction.createdBy === currentUser.id) {
      return transaction; // Own transaction
    }
  }
  
  throw new ForbiddenException('Cannot access this transaction');
}
```

### 5.4 Layer 4: Business Logic Validation

**Purpose**: Enforce business rules and workflows

**Examples**:

**Amount-Based Limits**
```
Rule: Finance Manager can approve up to $50,000
      Director can approve up to $500,000
      Board approval required above $500,000

Implementation:
async approveTransaction(transactionId, approverId) {
  const transaction = await getTransaction(transactionId);
  const approver = await getStaff(approverId);
  
  if (transaction.amount <= 50000 && approver.role === 'Finance Manager') {
    // Allow approval
  } else if (transaction.amount <= 500000 && approver.role === 'Director') {
    // Allow approval
  } else {
    throw new Error('Approval limit exceeded');
  }
}
```

**Separation of Duties**
```
Rule: Creator cannot approve their own transaction

Implementation:
async approveTransaction(transactionId, approverId) {
  const transaction = await getTransaction(transactionId);
  
  if (transaction.createdBy === approverId) {
    throw new Error('Cannot approve own transaction');
  }
  
  // Continue with approval...
}
```

**Multi-Signature Requirements**
```
Rule: Transactions over $100,000 require two approvers

Implementation:
async approveTransaction(transactionId, approverId) {
  const transaction = await getTransaction(transactionId);
  
  if (transaction.amount > 100000) {
    const approvals = await getApprovals(transactionId);
    
    if (approvals.length < 1) {
      // First approval
      await addApproval(transactionId, approverId);
      transaction.status = 'Pending Second Approval';
    } else if (approvals.length === 1) {
      // Second approval
      if (approvals[0].approverId === approverId) {
        throw new Error('Same person cannot provide both approvals');
      }
      await addApproval(transactionId, approverId);
      transaction.status = 'Approved';
    }
  }
}
```

**Time-Based Restrictions**
```
Rule: Weekend transactions require additional approval

Implementation:
async createTransaction(data, creatorId) {
  const isWeekend = isWeekendDay(new Date());
  
  if (isWeekend) {
    transaction.requiresAdditionalApproval = true;
    transaction.status = 'Pending Weekend Approval';
  } else {
    transaction.status = 'Pending Approval';
  }
  
  await saveTransaction(transaction);
}
```

### 5.5 Defense in Depth Example

**Scenario**: User tries to approve a transaction

```
Request: POST /api/transactions/123/approve

┌─── Layer 1: Authentication ───────────────┐
│ ✓ Valid JWT token                         │
│ ✓ Token not expired                       │
│ ✓ User account active                     │
└───────────────────────────────────────────┘
                 ↓
┌─── Layer 2: Permission Guard ─────────────┐
│ ✓ User has "transactions.approve"        │
│   permission in their role                │
└───────────────────────────────────────────┘
                 ↓
┌─── Layer 3: Resource Check ───────────────┐
│ ✓ Transaction exists                      │
│ ✓ Transaction in user's department        │
│ ✓ User did NOT create this transaction    │
│   (separation of duties)                  │
└───────────────────────────────────────────┘
                 ↓
┌─── Layer 4: Business Logic ───────────────┐
│ ✓ Transaction status is "Pending"         │
│ ✓ Transaction amount within user's limit  │
│ ✓ Not already approved by this user       │
│ ✓ Business hours OR has weekend approval  │
└───────────────────────────────────────────┘
                 ↓
         APPROVED
```

**If ANY layer fails, the entire operation is blocked.**

---

## 6. Permission Lifecycle

### 6.1 How Permissions are Created

**One source of truth for permissions:**

#### System-Defined Permissions (Secured Method)

**Who Creates**: Developers
**When**: During feature development
**How**: Permission definitions in code (seed files)
**Deployment**: Auto-created during migration/bootstrap

**Process**:

```
1. Developers build new feature
   Example: Document approval system
   
2. Developes identify required permissions
   - documents.create
   - documents.read
   - documents.update
   - documents.delete
   - documents.approve
   
3. Developes add to seed file
   File: src/database/seeds/permissions.seed.ts
   
4. Code is committed to git
   Permissions are version controlled
   
5. Code is deployed
   Migration runs automatically
   
6. System checks database
   - Permission exists? Update metadata
   - Permission missing? Create it
   
7. Permission available immediately
   Guards can now check for it
   Admins can assign it to roles
```

**Seed File Structure**:

```typescript
const permissions = [
  {
    name: "Create Documents",
    value: "documents.create",
    resource: "documents",
    action: "create",
    description: "Allows creation of new documents",
    category: "Document Management",
    riskLevel: "Medium",
    status: "Active",
    type: "System"
  },
  {
    name: "Approve Documents",
    value: "documents.approve",
    resource: "documents",
    action: "approve",
    description: "Allows approval of submitted documents",
    category: "Document Management",
    riskLevel: "High",
    status: "Active",
    type: "System"
  },
  // ... more permissions
];
```

**Advantages**:
Permissions tied to features (if feature exists, permission exists)
Version controlled (track changes in git)
Consistent across environments (dev, staging, production)
No manual coordination needed
Type-safe (TypeScript knows permission exists)
Self-documenting (permission list in codebase)

### 6.2 Bootstrap Process

**Initial System Setup**:

```
Step 1: Application First Start
├── No database tables exist
├── Run migrations
└── Create schema

Step 2: Bootstrap Process Executes
├── Create "System" user (special internal user)
│   ├── ID: Fixed UUID (00000000-0000-0000-0000-000000000000)
│   ├── Email: system@internal.app.com
│   ├── Cannot login (dummy password)
│   └── Represents system actions
│
├── Create all System permissions (from seed file)
│   ├── Read permission definitions
│   ├── Create each permission
│   └── Mark createdBy = System user
│
├── Create "Super Administrator" role
│   ├── Type: "System"
│   ├── Status: "Active"
│   ├── Assign ALL permissions to this role
│   └── Mark createdBy = System user
│
└── Create first Super Admin staff member
    ├── Email: from environment variable
    ├── Password: from environment variable
    ├── Assign "Super Administrator" role
    ├── Mark createdBy = System user
    └── Now this person can manage everything

Step 3: Application Ready
└── Super Admin can now login and configure roles
```

**Bootstrap Security**:
- Requires special secret key (SUPER_PASSWORD from environment)
- Can only run when database is empty (staff count = 0)
- Cannot be triggered via normal API
- Heavily logged for audit
- One-time process

### 6.3 Permission Updates

**Changing Permission Metadata**:

**Scenario**: Update permission description

```
Seed file changes:
OLD:
{
  name: "Approve Transactions",
  description: "Can approve transactions"
}

NEW:
{
  name: "Approve Transactions",
  description: "Can approve pending transactions up to $50,000"
}

On deployment:
- System detects permission exists
- Updates description field
- Does NOT change permission value/key
- Existing role assignments unaffected
```

**Safe to Update**:
- Display name
- Description
- Category
- Risk level
- Status (Active → Deprecated)

**Dangerous to Update**:
- Permission value/key (breaks guards)
- Resource name (changes meaning)
- Action name (changes meaning)

**Best Practice**: If permission meaning changes, create NEW permission and deprecate old one.

### 6.4 Permission Deprecation

**When to Deprecate**:
- Feature is removed/replaced
- Permission split into more granular ones
- Permission merged into broader one
- Security policy changes

**Process**:

```
Step 1: Mark as Deprecated
- Update status to "Deprecated"
- Add deprecation reason in description
- Keep in database (don't delete)

Step 2: Communicate
- Notify administrators
- Document in changelog
- Provide migration guide if replacement exists

Step 3: UI Changes
- Hide from "assign permission" interfaces
- Show warning on existing assignments
- Suggest replacement permission

Step 4: Gradual Migration
- Existing assignments remain valid
- No one can assign deprecated permission to new roles
- Admins gradually move to replacement

Step 5: Code Cleanup (later)
- Remove guards checking deprecated permission
- Keep permission in database for audit history
- Mark as "Archived" after significant time (e.g., 1 year)
```

**Example**:

```
OLD Permission (Deprecated):
- Value: "transactions.manage"
- Status: "Deprecated"
- Description: "DEPRECATED: Use transactions.create, 
                transactions.approve, etc. instead"

NEW Permissions (Active):
- Value: "transactions.create"
- Value: "transactions.approve"
- Value: "transactions.view"
```

**Why Not Delete?**:
- Audit logs reference the permission
- Roles may still have it assigned
- Historical reporting needs it
- Compliance requires permission history

---

## 7. Implementation Workflow

### 7.1 Developer Workflow

**Adding a New Feature with Permissions**:

```
┌─────────────────────────────────────────────────────┐
│ Step 1: Plan Feature                                │
├─────────────────────────────────────────────────────┤
│ - Design the feature                                │
│ - Identify what actions users can perform           │
│ - Determine who should access each action           │
│ - List required permissions                         │
└─────────────────────────────────────────────────────┘
                        ↓
┌─────────────────────────────────────────────────────┐
│ Step 2: Add Permissions to Seed File               │
├─────────────────────────────────────────────────────┤
│ File: src/database/seeds/permissions.seed.ts        │
│                                                      │
│ Add permission definitions:                         │
│ - Name, value, resource, action                     │
│ - Description, category, risk level                 │
│ - Ensure naming follows convention                  │
└─────────────────────────────────────────────────────┘
                        ↓
┌─────────────────────────────────────────────────────┐
│ Step 3: Implement Feature Code                      │
├─────────────────────────────────────────────────────┤
│ - Create routes/controllers                         │
│ - Add @RequirePermissions() guards                  │
│ - Implement service layer logic                     │
│ - Add resource-level checks                         │
│ - Implement business rules                          │
└─────────────────────────────────────────────────────┘
                        ↓
┌─────────────────────────────────────────────────────┐
│ Step 4: Write Tests                                 │
├─────────────────────────────────────────────────────┤
│ - Test with permission: Should succeed              │
│ - Test without permission: Should fail (403)        │
│ - Test resource ownership rules                     │
│ - Test business logic constraints                   │
└─────────────────────────────────────────────────────┘
                        ↓
┌─────────────────────────────────────────────────────┐
│ Step 5: Document                                    │
├─────────────────────────────────────────────────────┤
│ - Update API documentation                          │
│ - Document permission requirements                  │
│ - Describe what each permission allows              │
│ - Add examples                                      │
└─────────────────────────────────────────────────────┘
                        ↓
┌─────────────────────────────────────────────────────┐
│ Step 6: Commit and Create PR                        │
├─────────────────────────────────────────────────────┤
│ - Commit seed file changes                          │
│ - Commit feature code                               │
│ - Commit tests                                      │
│ - Commit documentation                              │
│ - Create pull request for review                    │
└─────────────────────────────────────────────────────┘
                        ↓
┌─────────────────────────────────────────────────────┐
│ Step 7: Deployment                                  │
├─────────────────────────────────────────────────────┤
│ - Merge to main branch                              │
│ - CI/CD pipeline runs                               │
│ - Migrations execute (creates permissions)          │
│ - Application deploys                               │
│ - Permissions available automatically               │
└─────────────────────────────────────────────────────┘
                        ↓
┌─────────────────────────────────────────────────────┐
│ Step 8: Notify Team                                 │
├─────────────────────────────────────────────────────┤
│ - Inform administrators about new feature           │
│ - Explain what new permissions do                   │
│ - Suggest which roles should have them              │
│ - Provide user documentation                        │
└─────────────────────────────────────────────────────┘
```

**Example: Adding Invoice Management Feature**

```
Permissions to add:
1. invoices.create - Create new invoices
2. invoices.read - View invoices
3. invoices.update - Edit draft invoices
4. invoices.delete - Delete draft invoices
5. invoices.send - Send invoices to customers
6. invoices.approve - Approve invoices before sending
7. invoices.export - Export invoice data

Seed file addition:
{
  name: "Create Invoices",
  value: "invoices.create",
  resource: "invoices",
  action: "create",
  description: "Allows creation of new customer invoices",
  category: "Financial Operations",
  riskLevel: "Medium",
  status: "Active",
  type: "System"
},
// ... other 6 permissions

Controller implementation:
@Controller('invoices')
export class InvoicesController {
  
  @Post()
  @RequirePermissions('invoices.create')
  async create(@Body() dto: CreateInvoiceDto) {
    // Create invoice logic
  }
  
  @Get(':id')
  @RequirePermissions('invoices.read')
  async findOne(@Param('id') id: string) {
    // Check if user can access this specific invoice
    // Based on department, ownership, etc.
  }
  
  @Post(':id/approve')
  @RequirePermissions('invoices.approve')
  async approve(@Param('id') id: string, @GetUser() user) {
    // Ensure user didn't create this invoice
    // Implement separation of duties
  }
}
```

### 7.2 Administrator Workflow

**Configuring Access for New Feature**:

```
┌─────────────────────────────────────────────────────┐
│ Step 1: Feature Notification                        │
├─────────────────────────────────────────────────────┤
│ - Receive notification about new feature            │
│ - Read feature documentation                        │
│ - Understand what new permissions do                │
│ - Review suggested role assignments                 │
└─────────────────────────────────────────────────────┘
                        ↓
┌─────────────────────────────────────────────────────┐
│ Step 2: Review Existing Roles                       │
├─────────────────────────────────────────────────────┤
│ - Open Admin UI → Access Control → Roles            │
│ - Review current roles and their responsibilities   │
│ - Determine which roles need new permissions        │
│ - Consider job functions and responsibilities       │
└─────────────────────────────────────────────────────┘
                        ↓
┌─────────────────────────────────────────────────────┐
│ Step 3: Assign Permissions to Roles                 │
├─────────────────────────────────────────────────────┤
│ Example: Invoice Management                         │
│                                                      │
│ Finance Manager role:                               │
│ ✓ invoices.create                                   │
│ ✓ invoices.read                                     │
│ ✓ invoices.update                                   │
│ ✓ invoices.approve                                  │
│ ✓ invoices.send                                     │
│ ✓ invoices.export                                   │
│                                                      │
│ Accountant role:                                    │
│ ✓ invoices.create                                   │
│ ✓ invoices.read                                     │
│ ✓ invoices.update (own only)                        │
│ ✗ invoices.approve (no approval rights)             │
│ ✗ invoices.send                                     │
│ ✗ invoices.export                                   │
└─────────────────────────────────────────────────────┘
                        ↓
┌─────────────────────────────────────────────────────┐
│ Step 4: Test Access                                 │
├─────────────────────────────────────────────────────┤
│ - Login as test user with each role                 │
│ - Verify can access appropriate features            │
│ - Verify cannot access restricted features          │
│ - Check error messages are appropriate              │
└─────────────────────────────────────────────────────┘
                        ↓
┌─────────────────────────────────────────────────────┐
│ Step 5: Communicate to Staff                        │
├─────────────────────────────────────────────────────┤
│ - Notify staff about new feature                    │
│ - Explain who has access                            │
│ - Provide user training if needed                   │
│ - Share documentation                               │
└─────────────────────────────────────────────────────┘
                        ↓
┌─────────────────────────────────────────────────────┐
│ Step 6: Monitor and Adjust                          │
├─────────────────────────────────────────────────────┤
│ - Monitor usage in audit logs                       │
│ - Listen to staff feedback                          │
│ - Adjust permissions if needed                      │
│ - Document any issues or improvements               │
└─────────────────────────────────────────────────────┘
```

**Creating a New Custom Role**:

```
Scenario: Organization needs "Regional Finance Manager" role

Step 1: Create Role
- Name: "Regional Finance Manager"
- Description: "Manages financial operations across multiple locations"
- Type: "Custom"
- Status: "Active"

Step 2: Assign Permissions
Select from existing system permissions:

Financial Operations:
✓ transactions.create
✓ transactions.read.all (across all locations)
✓ transactions.update
✓ transactions.approve (up to $100,000)
✓ invoices.create
✓ invoices.approve
✓ invoices.send

Staff Management:
✓ staff.read (regional staff only)
✓ staff.update (limited fields)

Reports:
✓ reports.view
✓ reports.export
✓ analytics.view.regional

NO approval for:
✗ staff.create (HR only)
✗ settings.update (IT only)
✗ roles.update (Super Admin only)

Step 3: Assign to Staff Members
- Select staff members who are regional managers
- System tracks: assigned by [Admin Name], assigned at [Date/Time]
- Audit log created for each assignment

Step 4: Document
- Add notes about role purpose
- Document any special considerations
- Note any amount limits or constraints
```

### 7.3 Testing Workflow

**Permission Testing Checklist**:

```
For Each New Permission:

□ Access WITH Permission
  - User with permission can access endpoint
  - Returns expected 200/201 response
  - Operation completes successfully
  
□ Access WITHOUT Permission
  - User without permission is blocked
  - Returns 403 Forbidden
  - Clear error message returned
  - Audit log entry created
  
□ Resource Ownership
  - User can access own resources
  - User cannot access others' resources (unless has .all scope)
  - Correct 403/404 responses
  
□ Business Logic
  - Amount limits enforced correctly
  - Separation of duties enforced
  - State transitions validated
  - Time-based rules applied
  
□ Edge Cases
  - Permission removed mid-session (next request fails)
  - Role changed mid-session (permissions update)
  - User deactivated (all access revoked)
  - Permission deprecated (still works for existing assignments)
```
---

## 8. Best Practices

### 8.1 Permission Design

**DO:**
Use clear, descriptive names (`transactions.approve` not `trans.app`)
Follow consistent naming convention (`resource.action.scope`)
Group related permissions by category
Document what each permission allows
Use appropriate risk levels
Keep permissions focused and granular (but not too granular)

**DON'T:**
Create overly broad permissions (`system.manage`)
Create too many fine-grained permissions (100+ for one feature)
Use abbreviations or unclear names
Mix multiple resources in one permission
Change permission meaning after creation
Delete permissions (deprecate instead)

### 8.2 Role Design

**DO:**
Design roles around job functions
Use descriptive role names
Document role responsibilities
Keep roles focused
Regularly review and update roles
Test roles with real scenarios

**DON'T:**
Create roles for specific people
Mix unrelated responsibilities in one role
Create too many similar roles
Grant permissions "just in case"
Allow role proliferation without governance

### 8.3 Security

**DO:**
Apply principle of least privilege
Enforce separation of duties for critical operations
Implement multiple security layers
Log all permission checks (success and failure)
Regularly audit access logs
Review and update permissions periodically
Test permission boundaries
Use strong authentication (2FA)

**DON'T:**
Grant admin access liberally
Allow self-approval
Skip resource-level checks
Trust client-side validation only
Ignore audit logs
Leave deprecated permissions assigned indefinitely

### 8.4 Compliance

**DO:**
Maintain complete audit trail
Log who granted permissions and when
Track who performed each action
Keep historical records
Document access control policies
Implement segregation of duties
Regular access reviews
Generate compliance reports

**DON'T:**
Delete audit logs
Allow permission changes without logging
Skip documentation
Ignore compliance requirements
Fail to review access periodically

### 8.5 Maintenance

**DO:**
Version control permission definitions
Use descriptive commit messages
Document permission changes in changelog
Communicate changes to team
Provide migration guides for deprecated permissions
Keep seed files organized
Regular cleanup of deprecated permissions

**DON'T:**
Make permission changes without documentation
Deploy breaking changes without notice
Leave orphaned permissions
Forget to update tests
Skip backward compatibility considerations

---

## 9. Compliance & Audit

### 9.1 What We Track

**Every action is logged with:**

```
Audit Log Entry:
├── Who: User ID and name
├── What: Action performed (ROLE_UPDATE, PERMISSION_ASSIGN, etc.)
├── When: Timestamp (ISO format)
├── Where: IP address, user agent
├── Resource: What was affected (role ID, permission ID)
├── Description: Human-readable description
├── Status: Success or failure
└── Context: Additional metadata
```

**Actions That Are Logged:**

**Access Control Changes**
- PERMISSION_CREATE
- PERMISSION_UPDATE
- PERMISSION_DEPRECATE
- ROLE_CREATE
- ROLE_UPDATE
- ROLE_DELETE
- ROLE_ASSIGN (to staff)
- ROLE_REVOKE (from staff)
- PERMISSION_ASSIGN (to role)
- PERMISSION_REVOKE (from role)

**Authentication & Authorization**
- LOGIN_SUCCESS
- LOGIN_FAILED
- LOGOUT
- TOKEN_REFRESH
- PERMISSION_DENIED (attempted unauthorized access)
- AUTHENTICATION_FAILED

**Resource Operations**
- TRANSACTION_CREATE
- TRANSACTION_APPROVE
- INVOICE_SEND
- REPORT_EXPORT
- etc. (all significant operations)

**System Events**
- SYSTEM_INITIALIZE (bootstrap)
- SYSTEM_MAINTENANCE
- BACKUP_CREATED
- CONFIGURATION_CHANGE

### 9.2 Compliance Reports

**Required Reports**:

**Access Summary Report**
- All roles and their permissions
- Staff assigned to each role
- When assignments were made
- By whom

**Permission Usage Report**
- Which permissions are actively used
- Which are never used (candidates for deprecation)
- Usage frequency
- By whom

**Access Changes Report**
- All permission/role changes in time period
- Who made changes
- What changed (before/after)
- Justification/reason

**Privilege Escalation Report**
- Staff members who gained new permissions
- When and by whom
- What new access was granted

**Separation of Duties Compliance**
- Verify no user can both create and approve
- Check for conflicting permissions
- Flag violations

**Failed Access Attempts**
- Users who attempted unauthorized access
- What they tried to access
- Frequency (detect attacks)

### 9.3 Audit Best Practices

**DO:**
Review audit logs regularly (daily/weekly)
Monitor for unusual patterns
Investigate failed permission checks
Verify separation of duties
Regular access reviews (quarterly)
Document review findings
Take action on anomalies

**DON'T:**
Ignore audit logs
Delete logs prematurely
Allow log tampering
Skip periodic reviews
Fail to investigate anomalies

### 9.4 Regulatory Compliance

**Financial Regulations Considerations:**

**SOX (Sarbanes-Oxley)**
- Segregation of duties enforced
- Change tracking and audit trails
- User access reviews
- Documentation of controls

**GDPR (if applicable)**
- Track who accessed personal data
- Data access logging
- Right to access information
- Ability to revoke access

**PCI-DSS (if handling cards)**
- Unique user IDs
- Access control based on business need
- Logged access to cardholder data
- Regular access reviews

**SOC 2**
- Access controls documented
- Principle of least privilege
- Regular access reviews
- Audit trail maintained

**Our System Supports:**
Complete audit trails
Segregation of duties enforcement
Granular access control
Regular review capabilities
Access change tracking
Automated compliance reports
Immutable audit logs

---

## 10. Team Responsibilities

### 10.1 Development Team

**Responsibilities:**

**Feature Development**
- Design features with security in mind
- Identify required permissions for each feature
- Add permissions to seed files
- Implement permission guards on routes
- Add resource-level authorization checks
- Implement business logic validation

**Code Quality**
- Write comprehensive tests for permission scenarios
- Document permission requirements in API docs
- Follow naming conventions
- Handle permission errors gracefully
- Return clear error messages

**Maintenance**
- Keep permission definitions up to date
- Deprecate unused permissions
- Update documentation
- Fix permission-related bugs
- Respond to security issues promptly

**Communication**
- Notify team about new permissions
- Document breaking changes
- Explain permission requirements
- Provide usage examples

### 10.2 System Administrators

**Responsibilities:**

**Role Management**
- Create and maintain roles
- Assign permissions to roles
- Regularly review role assignments
- Clean up unused roles

**Staff Management**
- Assign appropriate roles to staff
- Track who assigned roles and when
- Handle role change requests
- Revoke access when needed

**Monitoring**
- Review audit logs regularly
- Monitor for suspicious activity
- Investigate failed permission checks
- Generate compliance reports

**Communication**
- Train staff on new features
- Explain access policies
- Handle access requests
- Document administrative decisions

### 10.3 Security Team

**Responsibilities:**

**Policy Enforcement**
- Define access control policies
- Ensure separation of duties
- Review permission structures
- Audit access regularly

**Risk Management**
- Assess permission risk levels
- Identify privilege escalation risks
- Monitor for security incidents
- Respond to security alerts

**Compliance**
- Ensure regulatory compliance
- Generate compliance reports
- Document security controls
- Coordinate with auditors

**Improvement**
- Recommend security enhancements
- Review access patterns
- Identify security gaps
- Drive security initiatives

### 10.4 Management

**Responsibilities:**

**Governance**
- Approve access control policies
- Review high-risk permissions
- Oversee compliance
- Allocate resources for security

**Oversight**
- Regular security reviews
- Audit result reviews
- Risk assessment reviews
- Incident response oversight

**Decision Making**
- Approve role structure
- Authorize significant access changes
- Resolve access disputes
- Set security priorities

---

## Appendix A: Common Scenarios

### Scenario 1: Onboarding New Employee

```
1. HR creates staff record
2. HR selects appropriate role (e.g., "Accountant")
3. System automatically:
   - Assigns role to staff
   - Grants all permissions from that role
   - Records: assigned by [HR Name], assigned at [timestamp]
   - Creates audit log entry
4. Staff receives welcome email
5. Staff logs in - access is immediate
6. Manager verifies staff can access appropriate features
```

### Scenario 2: Employee Promotion

```
1. Manager submits promotion request
2. HR approves promotion
3. HR updates staff role from "Accountant" to "Finance Manager"
4. System automatically:
   - Revokes old role permissions
   - Grants new role permissions
   - Records change in audit log
   - Updates: updatedBy [HR Name], roleAssignedBy [HR Name]
5. Staff's next API request uses new permissions
6. Staff can now access manager-level features
```

### Scenario 3: Suspected Security Breach

```
1. Security team notices unusual activity in audit logs
2. Multiple failed permission checks from same user
3. Security team investigates:
   - Reviews what user tried to access
   - Checks if account is compromised
   - Examines recent activity
4. If confirmed breach:
   - Immediately disable account (accountLocked = true)
   - Revoke all active sessions (increment tokenVersion)
   - Force password reset
   - Investigate extent of breach
5. Notify affected parties
6. Generate incident report
7. Restore access only after verification
```

### Scenario 4: Quarterly Access Review

```
1. Security team generates access reports
2. For each department:
   - List all staff and their roles
   - List all permissions each staff has
   - Highlight high-risk permissions
   - Flag unused permissions
3. Department managers review their staff:
   - Verify each person still needs current role
   - Confirm high-risk permissions are justified
   - Request changes if needed
4. HR implements approved changes
5. Document review results
6. Schedule next review
```

### Scenario 5: New Feature Deployment

```
Day 1 - Development:
- Developer builds invoice approval feature
- Adds permissions to seed file
- Implements guards and logic
- Writes tests
- Creates documentation

Day 2 - Review:
- Code review focuses on security
- Verify permission checks are correct
- Confirm business logic enforced
- Approve and merge

Day 3 - Deployment:
- CI/CD pipeline deploys to production
- Migration runs - creates permissions automatically
- Application starts successfully
- Permissions immediately available

Day 4 - Configuration:
- Admin reviews new permissions
- Assigns to appropriate roles:
  * invoices.create → Accountant, Finance Manager
  * invoices.approve → Finance Manager only
- Tests with actual users
- Notifies staff about new feature

Day 5 - Monitoring:
- Monitor audit logs for usage
- Verify access working correctly
- Collect feedback
- Adjust if needed
```

---

## Appendix B: Glossary

**Authentication**
The process of verifying who a user is (username + password, 2FA, etc.)

**Authorization**
The process of verifying what a user can do (permissions, roles)

**Permission**
A granular access right to perform a specific action on a specific resource

**Role**
A named collection of permissions representing a job function

**Guard**
Code that enforces permission checks at the route level

**Resource**
An entity in the system (transactions, invoices, users, etc.)

**Action**
An operation performed on a resource (create, read, update, delete, approve, etc.)

**Scope**
The range of resources a permission applies to (own, department, all)

**Separation of Duties**
Security principle where critical operations require multiple people (creator ≠ approver)

**Principle of Least Privilege**
Security principle where users get only minimum necessary permissions

**Audit Log**
Immutable record of all actions performed in the system

**System Permission**
Permission defined by developers in code, auto-created on deployment

**Custom Permission**
Permission created by administrators via UI for organization-specific needs

**Role Assignment**
The act of giving a staff member a role (and all its permissions)

**Permission Guard**
Decorator that blocks route access unless user has required permission(s)

**Bootstrap**
Initial system setup process that creates first admin and permissions

**Seed File**
Code file containing permission definitions, executed during deployment

**Deprecated Permission**
Permission no longer used in code but kept for audit history

**Multi-Signature/Multi-Sig**
Requirement for multiple approvals for high-value operations

---

## Appendix C: Quick Reference

### Permission Naming Pattern

```
Format: resource.action[.scope]

Examples:
- transactions.create
- transactions.read.own
- transactions.approve
- reports.export
- settings.update
```

### Risk Levels

```
Low: Read-only, public data
Medium: Create/update, department data
High: Delete, approve, system-wide access
```

### Guard Usage

```typescript
// Single permission
@RequirePermissions('transactions.approve')

// Multiple permissions (user needs ALL)
@RequirePermissions('transactions.approve', 'transactions.read')

// In service (resource-level check)
if (!user.hasPermission('transactions.read.all')) {
  // Check ownership or department
}
```

### Common HTTP Status Codes

```
200 OK: Success
201 Created: Resource created
400 Bad Request: Invalid input
401 Unauthorized: Not authenticated
403 Forbidden: No permission
404 Not Found: Resource doesn't exist
500 Internal Server Error: Server error
```

### Bootstrap Requirements

```
Environment Variables:
- SUPER_PASSWORD: Secret to trigger bootstrap
- SUPER_ADMIN_EMAIL: First admin email
- SUPER_ADMIN_PASSWORD: First admin password
- SUPER_ADMIN_FIRST_NAME: First admin first name
- SUPER_ADMIN_LAST_NAME: First admin last name
```

---

## Conclusion

This access control system provides:

**Security**: Multi-layered protection with defense in depth
**Compliance**: Complete audit trails and separation of duties
**Scalability**: Supports growth without architectural changes
**Maintainability**: Version-controlled, auto-seeded permissions
**Flexibility**: Fine-grained control with business logic validation
**Auditability**: Every action logged with full context
**Clarity**: Clear roles, permissions, and responsibilities

**Remember:**
- Permissions are defined by developers (in code)
- Roles are configured by administrators (in UI)
- Security is enforced at multiple layers
- Everything is audited for compliance
- Separation of duties prevents fraud
- Principle of least privilege guides all decisions

---

## Document Version

Version: 1.0
Last Updated: 25/10/2025
Author: Yakubu Abdul-Karim (Sahabia)
Role: Co-Engineer