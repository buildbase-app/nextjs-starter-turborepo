# Media Library & Asset Management Comparison

## Overview

This document compares the media library and asset management implementations between:

- **Reference**: `org-based-saas-template` (full-featured implementation)
- **Current**: `cms-monorepo-template` (our implementation)

## Executive Summary

### Feature Comparison Table

| Feature                    | User App | Admin App | Reference |
| -------------------------- | -------- | --------- | --------- |
| **Asset Upload**           | ✅       | ✅        | ✅        |
| **Asset Listing**          | ✅       | ✅        | ✅        |
| **Asset Deletion**         | ✅       | ✅        | ✅        |
| **Asset Preview**          | ✅       | ✅        | ✅        |
| **Folder CRUD**            | ✅       | ❌        | ✅        |
| **Folder Tree**            | ✅       | ❌        | ✅        |
| **Move Folder**            | ❌       | ❌        | ✅        |
| **Tag CRUD**               | ✅       | ❌        | ✅        |
| **Move Asset to Folder**   | ❌       | ❌        | ✅        |
| **Assign Tags to Asset**   | ❌       | ❌        | ✅        |
| **Remove Tags from Asset** | ❌       | ❌        | ✅        |
| **Service Layer**          | ❌       | ❌        | ✅        |
| **Validation Logic**       | ⚠️ Basic | ❌        | ✅        |
| **React Hooks**            | ❌       | ❌        | ✅        |
| **Full Media Library UI**  | ❌       | ⚠️ Basic  | ✅        |

### ✅ Implemented in CMS Monorepo

**User App (`apps/user`):**

- ✅ Asset upload (direct to storage via signed URLs)
- ✅ Asset listing with pagination
- ✅ Asset deletion
- ✅ Folder Management API (CRUD endpoints)
- ✅ Tag Management API (CRUD endpoints)
- ✅ Folder tree endpoint

**Admin App (`apps/admin`):**

- ✅ Asset upload (direct to storage via signed URLs) - **with admin workspace handling**
- ✅ Asset listing with pagination (across all workspaces)
- ✅ Asset deletion
- ✅ Basic admin UI for asset management

**Shared:**

- ✅ Folder support (database schema exists)
- ✅ Tag support (database schema exists)
- ✅ Dialog components for folder/tag operations (in `@cms/dialog-manager`)

### ❌ Missing Features

**Admin App:**

- ❌ **Folder Management API** - No CRUD endpoints for folders (user app has them)
- ❌ **Tag Management API** - No CRUD endpoints for tags (user app has them)
- ❌ **Asset Organization API** - No endpoints for moving assets to folders or assigning tags

**Both Apps:**

- ❌ **Asset Organization API** - No endpoints for moving assets to folders or assigning tags
- ❌ **Move Folder API** - No endpoint to move folders
- ❌ **Media Library UI Components** - Missing full-featured media library page integration
- ❌ **React Hooks** - Missing custom hooks for media library operations
- ❌ **Service Layer** - Missing folder and tag service classes with validation
- ❌ **Validation & Business Logic** - Missing folder depth validation, tag slug generation, tag limits, etc.

---

## Detailed Feature Comparison

### 1. Database Schema

#### Reference Implementation (`org-based-saas-template`)

```prisma
model Assets {
  id             String   @id @default(auto()) @map("_id") @db.ObjectId
  filename       String
  path           String
  url            String
  size           Int
  contentType    String
  bucket         String
  isPublic       Boolean  @default(false)
  metadata       Json?
  organizationId String   @db.ObjectId
  userId         String   @db.ObjectId
  folderId       String?  @db.ObjectId
  createdAt      DateTime @default(now())
  updatedAt      DateTime @updatedAt

  user         User         @relation(...)
  organization Organization @relation(...)
  folder       MediaFolder? @relation(...)
  assetTags    AssetTag[]

  @@index([organizationId, folderId])
  @@index([organizationId, userId])
}

model MediaFolder {
  id             String   @id @default(auto()) @map("_id") @db.ObjectId
  name           String
  description    String?
  parentFolderId String?  @db.ObjectId
  organizationId String   @db.ObjectId
  userId         String   @db.ObjectId
  createdAt      DateTime @default(now())
  updatedAt      DateTime @updatedAt

  organization Organization @relation(...)
  user         User         @relation(...)
  parent       MediaFolder? @relation("FolderHierarchy", fields: [parentFolderId], references: [id])
  children     MediaFolder[] @relation("FolderHierarchy")
  assets       Assets[]

  @@unique([organizationId, parentFolderId, name])
  @@index([organizationId, parentFolderId])
}

model MediaTag {
  id             String   @id @default(auto()) @map("_id") @db.ObjectId
  name           String
  slug           String
  color          String?
  organizationId String   @db.ObjectId
  userId         String   @db.ObjectId
  createdAt      DateTime @default(now())
  updatedAt      DateTime @updatedAt

  organization Organization @relation(...)
  user         User         @relation(...)
  assetTags    AssetTag[]

  @@unique([organizationId, slug])
  @@index([organizationId])
}

model AssetTag {
  id             String   @id @default(auto()) @map("_id") @db.ObjectId
  assetId        String   @db.ObjectId
  tagId          String   @db.ObjectId
  organizationId String   @db.ObjectId
  createdAt      DateTime @default(now())

  asset        Assets    @relation(...)
  tag          MediaTag  @relation(...)
  organization Organization @relation(...)

  @@unique([assetId, tagId])
  @@index([assetId])
  @@index([tagId])
  @@index([organizationId])
}
```

#### Current Implementation (`cms-monorepo-template`)

```prisma
model Asset {
  id          String  @id @default(auto()) @map("_id") @db.ObjectId
  filename    String
  path        String
  url         String
  size        Int
  contentType String
  bucket      String
  isPublic    Boolean @default(false)
  metadata    Json?
  workspaceId String    @db.ObjectId
  userId      String    @db.ObjectId
  folderId    String?   @db.ObjectId
  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt

  workspace   Workspace @relation(...)
  user        User      @relation(...)
  folder      AssetFolder? @relation(...)
  assetTags   AssetTag[]

  @@index([workspaceId, folderId])
  @@index([workspaceId, userId])
}

model AssetFolder {
  // Similar structure to MediaFolder
  // Uses workspaceId instead of organizationId
}

model AssetTag {
  // Similar structure to MediaTag
  // Uses workspaceId instead of organizationId
}

model MediaTag {
  // Similar to AssetTag but separate model
}
```

**Status**: ✅ Schema is similar, but uses `workspaceId` instead of `organizationId`

---

### 2. API Endpoints

#### Reference Implementation

**Folders:**

- `POST /api/organizations/[orgId]/media-library/folders` - Create folder
- `GET /api/organizations/[orgId]/media-library/folders` - List folders
- `GET /api/organizations/[orgId]/media-library/folders/tree` - Get folder tree
- `PATCH /api/organizations/[orgId]/media-library/folders/[folderId]` - Update folder
- `DELETE /api/organizations/[orgId]/media-library/folders/[folderId]` - Delete folder
- `POST /api/organizations/[orgId]/media-library/folders/[folderId]/move` - Move folder

**Tags:**

- `POST /api/organizations/[orgId]/media-library/tags` - Create tag
- `GET /api/organizations/[orgId]/media-library/tags` - List tags
- `PATCH /api/organizations/[orgId]/media-library/tags/[tagId]` - Update tag
- `DELETE /api/organizations/[orgId]/media-library/tags/[tagId]` - Delete tag

**Asset Organization:**

- `POST /api/organizations/[orgId]/media-library/assets/[assetId]/move` - Move asset to folder
- `POST /api/organizations/[orgId]/media-library/assets/[assetId]/tags` - Assign tags
- `DELETE /api/organizations/[orgId]/media-library/assets/[assetId]/tags` - Remove tags

**Assets:**

- `GET /api/organizations/[orgId]/assets` - List assets (with folder/tag filters)
- `POST /api/organizations/[orgId]/assets/upload/signed-url` - Get signed URL
- `POST /api/organizations/[orgId]/assets/upload/complete` - Complete upload
- `GET /api/organizations/[orgId]/assets/[assetId]` - Get asset
- `DELETE /api/organizations/[orgId]/assets/[assetId]` - Delete asset

#### Current Implementation

**User App (`apps/user`):**

- `GET /api/assets` - List assets (supports folderId and tagIds filters)
- `POST /api/assets/upload` - Get signed URL
- `POST /api/assets/upload/complete` - Complete upload
- `GET /api/assets/[id]` - Get asset
- `DELETE /api/assets/[id]` - Delete asset
- ✅ `GET /api/folders` - List folders
- ✅ `POST /api/folders` - Create folder
- ✅ `GET /api/folders/tree` - Get folder tree
- ✅ `GET /api/folders/[id]` - Get folder
- ✅ `PATCH /api/folders/[id]` - Update folder
- ✅ `DELETE /api/folders/[id]` - Delete folder
- ✅ `GET /api/tags` - List tags
- ✅ `POST /api/tags` - Create tag
- ✅ `GET /api/tags/[id]` - Get tag
- ✅ `PATCH /api/tags/[id]` - Update tag
- ✅ `DELETE /api/tags/[id]` - Delete tag

**Admin App (`apps/admin`):**

- `GET /api/assets` - List assets (across all workspaces)
- `POST /api/assets/upload` - Get signed URL (admin can upload without workspace)
- `POST /api/assets/upload/complete` - Complete upload (admin workspace handling)
- `GET /api/assets/[id]` - Get asset
- `DELETE /api/assets/[id]` - Delete asset

**Missing in Admin App:**

- ❌ All folder management endpoints (user app has them)
- ❌ All tag management endpoints (user app has them)

**Missing in Both Apps:**

- ❌ Asset organization endpoints (move to folder, assign tags)

**Status**:

- ✅ User app has folder/tag APIs
- ❌ Admin app missing folder/tag APIs
- ❌ Both apps missing asset organization APIs

---

### 3. Service Layer

#### Reference Implementation

**Services:**

- `MediaFolderService` - Folder CRUD, validation, depth checking, path computation
- `MediaTagService` - Tag CRUD, slug generation, validation
- `AssetOrganizationService` - Move assets, assign/remove tags
- `AssetsService` - Asset operations

**Features:**

- Folder name uniqueness validation
- Folder depth validation (max 10 levels)
- Circular reference prevention
- Tag slug auto-generation
- Tag uniqueness per organization
- Max 20 tags per asset validation

#### Current Implementation

**Services:**

- `AssetsRepository` - Basic asset CRUD operations
- `AssetsFilters` - Asset filtering logic

**Missing:**

- ❌ `AssetFolderService` - Folder management
- ❌ `AssetTagService` - Tag management
- ❌ `AssetOrganizationService` - Asset organization operations
- ❌ Validation logic for folders and tags
- ❌ Business rules (depth limits, tag limits, etc.)

**Status**: ❌ Missing folder and tag service layers

---

### 4. Frontend Components

#### Reference Implementation

**Components:**

- `MediaLibraryPage` - Main media library page with full UI
- `AssetGrid` - Grid view of assets
- `FolderTreeSidebar` - Folder tree navigation
- `BreadcrumbNav` - Breadcrumb navigation
- `SearchAndFilters` - Advanced search and filtering
- `CreateFolderDialog` - Create folder dialog
- `EditFolderDialog` - Edit folder dialog
- `MoveFolderDialog` - Move folder dialog
- `AssignTagsDialog` - Assign tags dialog
- `MoveAssetDialog` - Move asset dialog

**Features:**

- Grid/List view toggle
- Folder navigation
- Tag filtering
- MIME type filtering
- Search functionality
- Upload with folder assignment
- Drag and drop upload
- Asset preview
- Asset actions (move, tag, delete)

#### Current Implementation

**Components:**

- `MediaLibrary` (in packages/components) - Basic media library component
- `AssetGrid` - Asset grid display
- `FolderTree` - Folder tree sidebar
- `BreadcrumbNav` - Breadcrumb navigation
- `SearchAndFilters` - Search and filters
- Dialog components in `@cms/dialog-manager`:
  - `CreateFolderDialog`
  - `EditFolderDialog`
  - `MoveFolderDialog`
  - `CreateTagDialog`
  - `EditTagDialog`
  - `AssignTagsDialog`
  - `MoveAssetDialog`
  - `MediaUploadDialog`
  - `AssetPreviewDialog`

**Admin UI:**

- Basic assets page (`apps/admin/src/app/(dashboard)/assets/page.tsx`)
- Simple table view
- Upload functionality
- Preview functionality

**Missing:**

- ❌ Full-featured media library page integration
- ❌ React hooks for media library operations
- ❌ Integration with folder/tag management dialogs
- ❌ Advanced filtering UI
- ❌ View mode toggle (grid/list)

**Status**: ⚠️ Components exist but not fully integrated

---

### 5. React Hooks

#### Reference Implementation

**Hooks (`use-media-library.ts`):**

- `useFolderTree()` - Get folder tree
- `useFolders()` - List folders with pagination
- `useFolder()` - Get folder by ID
- `useCreateFolder()` - Create folder mutation
- `useUpdateFolder()` - Update folder mutation
- `useDeleteFolder()` - Delete folder mutation
- `useMoveFolder()` - Move folder mutation
- `useTags()` - List tags
- `useTag()` - Get tag by ID
- `useCreateTag()` - Create tag mutation
- `useUpdateTag()` - Update tag mutation
- `useDeleteTag()` - Delete tag mutation
- `useAssets()` - List assets with filters
- `useAsset()` - Get asset by ID
- `useMoveAssetToFolder()` - Move asset mutation
- `useAssignTagsToAsset()` - Assign tags mutation
- `useRemoveTagsFromAsset()` - Remove tags mutation

#### Current Implementation

**Hooks:**

- ❌ No custom hooks for media library operations
- Uses direct API calls in components

**Status**: ❌ Missing React hooks layer

---

### 6. Business Logic & Validation

#### Reference Implementation

**Folder Validation:**

- Name length: 1-255 characters
- Allowed characters: alphanumeric, spaces, hyphens, underscores
- Unique name within parent folder
- Max depth: 10 levels
- Circular reference prevention
- Path computation (dynamic, not stored)

**Tag Validation:**

- Name length: 1-50 characters
- Allowed characters: alphanumeric, spaces, hyphens, underscores
- Unique slug per organization
- Auto-generated slug from name
- Max 20 tags per asset

**Asset Organization:**

- Move asset to folder (with validation)
- Assign tags (with limit checking)
- Remove tags

#### Current Implementation

**Validation:**

- ❌ No folder validation
- ❌ No tag validation
- ❌ No business rules enforcement

**Status**: ❌ Missing validation and business logic

---

### 7. Permissions & Access Control

#### Reference Implementation

**Permissions:**

- `ASSETS.READ` - View files, folders, tags
- `ASSETS.CREATE` - Upload files, create folders/tags
- `ASSETS.UPDATE` - Modify files, folders, tags
- `ASSETS.DELETE` - Delete files, folders, tags

**Features:**

- Permission checks on all endpoints
- HOC for permission-based access (`withAuthObjectPermission`)
- Feature flags for media library access

#### Current Implementation

**Permissions:**

- Uses `withAuth` middleware with `APP_ROLES` (admin/user)
- No granular permissions for assets/folders/tags
- No permission-based UI rendering

**Status**: ⚠️ Basic auth exists, but missing granular permissions

---

## Implementation Gap Analysis

### Critical Missing Features

1. **Admin App: Folder Management API** (Priority: High)
   - ❌ Admin app missing folder CRUD endpoints
   - ✅ User app has folder APIs
   - Need to add folder endpoints to admin app
   - Move folder endpoint (missing in both apps)
   - Validation and business logic (missing in both apps)

2. **Admin App: Tag Management API** (Priority: High)
   - ❌ Admin app missing tag CRUD endpoints
   - ✅ User app has tag APIs
   - Need to add tag endpoints to admin app
   - Tag slug generation (basic exists in user app, needs improvement)
   - Validation and uniqueness checks (needs improvement)

3. **Asset Organization API** (Priority: High) - Missing in BOTH apps
   - Move asset to folder
   - Assign tags to asset
   - Remove tags from asset
   - Tag limit validation (max 20)

4. **Service Layer** (Priority: High)
   - `AssetFolderService` class
   - `AssetTagService` class
   - `AssetOrganizationService` class
   - Validation methods
   - Business rule enforcement

5. **React Hooks** (Priority: Medium)
   - Custom hooks for all media library operations
   - React Query integration
   - Optimistic updates
   - Cache management

6. **Full Media Library UI** (Priority: Medium)
   - Complete media library page
   - Folder tree integration
   - Tag management UI
   - Advanced filtering
   - View mode toggle

7. **Validation & Business Logic** (Priority: High)
   - Folder depth validation
   - Folder name uniqueness
   - Tag slug generation
   - Tag limit enforcement
   - Circular reference prevention

8. **Permissions System** (Priority: Low)
   - Granular permissions (ASSETS.READ, ASSETS.CREATE, etc.)
   - Permission-based UI rendering
   - Permission checks in API routes

---

## Recommendations

### Phase 1: Core Functionality (High Priority)

1. Implement folder management API endpoints
2. Implement tag management API endpoints
3. Implement asset organization API endpoints
4. Create service layer classes with validation
5. Add business logic and validation rules

### Phase 2: Frontend Integration (Medium Priority)

1. Create React hooks for media library operations
2. Integrate existing dialog components with API
3. Build full media library page
4. Add advanced filtering and search

### Phase 3: Polish & Permissions (Low Priority)

1. Implement granular permissions system
2. Add feature flags
3. Optimize performance
4. Add comprehensive error handling

---

## Files to Create/Update

### API Routes (Missing)

**Admin App:**

```
apps/admin/src/app/api/folders/
  - route.ts (GET, POST) - Copy from user app, adapt for admin
  - [id]/route.ts (GET, PATCH, DELETE) - Copy from user app, adapt for admin
  - [id]/move/route.ts (POST) - NEW (missing in both apps)
  - tree/route.ts (GET) - Copy from user app, adapt for admin

apps/admin/src/app/api/tags/
  - route.ts (GET, POST) - Copy from user app, adapt for admin
  - [id]/route.ts (GET, PATCH, DELETE) - Copy from user app, adapt for admin

apps/admin/src/app/api/assets/[id]/
  - move/route.ts (POST) - NEW (missing in both apps)
  - tags/route.ts (POST, DELETE) - NEW (missing in both apps)
```

**User App:**

```
apps/user/src/app/api/folders/[id]/
  - move/route.ts (POST) - NEW (missing)

apps/user/src/app/api/assets/[id]/
  - move/route.ts (POST) - NEW (missing)
  - tags/route.ts (POST, DELETE) - NEW (missing)
```

### Services (Missing)

```
packages/database/src/assets/
  - folders.repository.ts
  - tags.repository.ts
  - asset-organization.service.ts
```

### Hooks (Missing)

```
apps/admin/src/hooks/
  - use-media-library.ts
```

### UI Components (Partially Missing)

```
apps/admin/src/app/(dashboard)/media-library/
  - page.tsx (full implementation)
```

---

## Conclusion

The current implementation has a solid foundation with:

- ✅ Database schema for folders and tags
- ✅ Basic asset management in both apps
- ✅ Dialog components for folder/tag operations
- ✅ Storage integration
- ✅ **User app has folder and tag management APIs**

### Key Findings:

1. **User App** (`apps/user`):
   - ✅ Has complete folder management APIs
   - ✅ Has complete tag management APIs
   - ✅ Has asset upload APIs
   - ❌ Missing asset organization APIs (move to folder, assign tags)
   - ❌ Missing move folder endpoint

2. **Admin App** (`apps/admin`):
   - ✅ Has asset upload APIs (with admin workspace handling)
   - ✅ Has asset listing (across all workspaces)
   - ❌ **Missing folder management APIs** (should copy from user app)
   - ❌ **Missing tag management APIs** (should copy from user app)
   - ❌ Missing asset organization APIs

3. **Both Apps Missing:**
   - ❌ Asset organization APIs (move asset, assign/remove tags)
   - ❌ Move folder endpoint
   - ❌ Service layer with validation
   - ❌ Business logic enforcement (folder depth, tag limits)
   - ❌ React hooks for frontend integration

### Next Steps:

1. **Immediate**: Copy folder and tag APIs from user app to admin app (adapt for admin context)
2. **High Priority**: Implement asset organization APIs in both apps
3. **High Priority**: Add move folder endpoint to both apps
4. **Medium Priority**: Create service layer with validation
5. **Medium Priority**: Add React hooks for frontend integration

The reference implementation provides a complete, production-ready media library system that can serve as a blueprint for completing the current implementation.
