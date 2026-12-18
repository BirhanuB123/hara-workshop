-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateTable
CREATE TABLE "public"."accounts_customerprofile" (
    "id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "address" VARCHAR(255),
    "city" VARCHAR(100) NOT NULL DEFAULT 'Addis Ababa',
    "company_name" VARCHAR(200),
    "tin_number" VARCHAR(50),
    "notes" TEXT,
    "user_id" UUID NOT NULL,

    CONSTRAINT "accounts_customerprofile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."accounts_employeeprofile" (
    "id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "department" VARCHAR(100),
    "job_title" VARCHAR(100),
    "hire_date" DATE,
    "emergency_contact" VARCHAR(100),
    "skills" TEXT,
    "user_id" UUID NOT NULL,

    CONSTRAINT "accounts_employeeprofile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."accounts_user" (
    "password" VARCHAR(128) NOT NULL,
    "last_login" TIMESTAMPTZ(6),
    "is_superuser" BOOLEAN NOT NULL DEFAULT false,
    "id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "email" VARCHAR(254) NOT NULL,
    "first_name" VARCHAR(150) NOT NULL,
    "last_name" VARCHAR(150) NOT NULL,
    "phone_number" VARCHAR(30),
    "role" VARCHAR(30) NOT NULL DEFAULT 'CUSTOMER',
    "avatar" VARCHAR(500),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_staff" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "accounts_user_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."bot_staff" (
    "id" UUID NOT NULL,
    "telegram_id" VARCHAR(30) NOT NULL,
    "name" VARCHAR(100) NOT NULL DEFAULT '',
    "role" VARCHAR(20) NOT NULL DEFAULT 'staff',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "bot_staff_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."core_auditlog" (
    "id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "action" VARCHAR(50) NOT NULL,
    "resource" VARCHAR(100) NOT NULL,
    "resource_id" VARCHAR(100),
    "ip_address" INET,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "user_id" UUID,

    CONSTRAINT "core_auditlog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."core_workshopsettings" (
    "id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "name" VARCHAR(255) NOT NULL DEFAULT 'Hara Workshop',
    "tagline" VARCHAR(255) NOT NULL DEFAULT 'Metal and Wood Solution',
    "phone" VARCHAR(50) NOT NULL DEFAULT '+251926629999',
    "email" VARCHAR(254) NOT NULL DEFAULT 'info@haraworkshop.com',
    "telegram" VARCHAR(100) NOT NULL DEFAULT '@haraworkshop',
    "address" VARCHAR(255) NOT NULL DEFAULT 'Addis Ababa, Bole Arabsa, Water Tanker',
    "address_amharic" VARCHAR(255) NOT NULL DEFAULT 'አዲስ አበባ ቦሌ አራብሳ ውሃ ታንከር',
    "working_hours" VARCHAR(255) NOT NULL DEFAULT 'Mon - Sat: 8:00 AM - 6:00 PM',
    "currency" VARCHAR(10) NOT NULL DEFAULT 'ETB',
    "vat_percentage" DECIMAL(5,2) NOT NULL DEFAULT 15.0,
    "quote_validity_days" INTEGER NOT NULL DEFAULT 15,
    "logo" VARCHAR(500),

    CONSTRAINT "core_workshopsettings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."inventory_inventorytransaction" (
    "id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "transaction_type" VARCHAR(30) NOT NULL,
    "quantity" DECIMAL(12,2) NOT NULL,
    "unit_cost" DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    "total_cost" DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    "notes" VARCHAR(255),
    "performed_by_id" UUID,
    "material_id" UUID NOT NULL,

    CONSTRAINT "inventory_inventorytransaction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."inventory_material" (
    "id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "sku" VARCHAR(50) NOT NULL,
    "name" VARCHAR(200) NOT NULL,
    "category" VARCHAR(50) NOT NULL DEFAULT 'STEEL',
    "unit" VARCHAR(20) NOT NULL DEFAULT 'PIECE',
    "current_stock" DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    "minimum_stock" DECIMAL(12,2) NOT NULL DEFAULT 5.00,
    "unit_cost" DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    "location" VARCHAR(100) NOT NULL DEFAULT 'Main Rack A',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "supplier_id" UUID,

    CONSTRAINT "inventory_material_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."messaging_conversation" (
    "id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "subject" VARCHAR(200) NOT NULL DEFAULT 'General Workshop Inquiry',
    "status" VARCHAR(20) NOT NULL DEFAULT 'OPEN',
    "last_message_at" TIMESTAMPTZ(6) NOT NULL,
    "customer_id" UUID NOT NULL,
    "order_id" UUID,
    "quotation_id" UUID,

    CONSTRAINT "messaging_conversation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."messaging_message" (
    "id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "content" TEXT NOT NULL,
    "attachment" VARCHAR(500),
    "is_read" BOOLEAN NOT NULL DEFAULT false,
    "conversation_id" UUID NOT NULL,
    "sender_id" UUID NOT NULL,

    CONSTRAINT "messaging_message_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."notifications_notification" (
    "id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "title" VARCHAR(200) NOT NULL,
    "message" TEXT NOT NULL,
    "notification_type" VARCHAR(30) NOT NULL DEFAULT 'SYSTEM',
    "link_url" VARCHAR(255),
    "is_read" BOOLEAN NOT NULL DEFAULT false,
    "user_id" UUID NOT NULL,

    CONSTRAINT "notifications_notification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."orders_order" (
    "id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "order_number" VARCHAR(50) NOT NULL,
    "status" VARCHAR(30) NOT NULL DEFAULT 'PENDING',
    "total_amount" DECIMAL(12,2) NOT NULL DEFAULT 0.0,
    "paid_amount" DECIMAL(12,2) NOT NULL DEFAULT 0.0,
    "delivery_address" VARCHAR(255),
    "delivery_city" VARCHAR(100) NOT NULL DEFAULT 'Addis Ababa',
    "expected_delivery_date" DATE,
    "notes" TEXT,
    "customer_id" UUID,
    "quote_id" UUID,
    "telegram_chat_id" VARCHAR(50) NOT NULL DEFAULT '',
    "telegram_last_notified_status" VARCHAR(50) NOT NULL DEFAULT '',
    "telegram_linked_at" TIMESTAMPTZ(6),
    "customer_email" VARCHAR(254) NOT NULL DEFAULT '',
    "customer_name" VARCHAR(200) NOT NULL DEFAULT '',
    "customer_phone" VARCHAR(50) NOT NULL DEFAULT '',

    CONSTRAINT "orders_order_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."orders_orderitem" (
    "id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "item_title" VARCHAR(200) NOT NULL,
    "description" TEXT,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "unit_price" DECIMAL(12,2) NOT NULL DEFAULT 0.0,
    "total_price" DECIMAL(12,2) NOT NULL DEFAULT 0.0,
    "order_id" UUID NOT NULL,
    "product_id" UUID,

    CONSTRAINT "orders_orderitem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."production_productionjob" (
    "id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "job_code" VARCHAR(50) NOT NULL,
    "stage" VARCHAR(50) NOT NULL DEFAULT 'ORDER_CONFIRMED',
    "priority" VARCHAR(20) NOT NULL DEFAULT 'MEDIUM',
    "progress_percentage" INTEGER NOT NULL DEFAULT 0,
    "start_date" DATE,
    "expected_completion" DATE,
    "actual_completion" DATE,
    "notes" TEXT,
    "order_id" UUID NOT NULL,
    "supervisor_id" UUID,

    CONSTRAINT "production_productionjob_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."production_productionlog" (
    "id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "previous_stage" VARCHAR(50) NOT NULL,
    "new_stage" VARCHAR(50) NOT NULL,
    "progress_percentage" INTEGER NOT NULL,
    "notes" TEXT,
    "image" VARCHAR(500),
    "job_id" UUID NOT NULL,
    "updated_by_id" UUID,

    CONSTRAINT "production_productionlog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."production_productiontask" (
    "id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "title" VARCHAR(200) NOT NULL,
    "stage" VARCHAR(50) NOT NULL,
    "is_completed" BOOLEAN NOT NULL DEFAULT false,
    "notes" TEXT,
    "assigned_to_id" UUID,
    "job_id" UUID NOT NULL,

    CONSTRAINT "production_productiontask_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."products_category" (
    "id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "name" VARCHAR(100) NOT NULL,
    "slug" VARCHAR(120) NOT NULL,
    "description" TEXT,
    "image" VARCHAR(500),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "description_am" TEXT NOT NULL DEFAULT '',
    "name_am" VARCHAR(100) NOT NULL DEFAULT '',

    CONSTRAINT "products_category_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."products_product" (
    "id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "name" VARCHAR(200) NOT NULL,
    "sku" VARCHAR(50) NOT NULL,
    "description" TEXT NOT NULL,
    "material" VARCHAR(200) NOT NULL,
    "dimensions_length" DECIMAL(8,2),
    "dimensions_width" DECIMAL(8,2),
    "dimensions_height" DECIMAL(8,2),
    "dimensions_unit" VARCHAR(10) NOT NULL DEFAULT 'cm',
    "starting_price" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "unit" VARCHAR(30) NOT NULL DEFAULT 'piece',
    "is_featured" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "stock_status" VARCHAR(20) NOT NULL DEFAULT 'MADE_TO_ORDER',
    "is_customizable" BOOLEAN NOT NULL DEFAULT true,
    "category_id" UUID,
    "applications" VARCHAR(255) NOT NULL DEFAULT '',
    "customization_options" TEXT NOT NULL DEFAULT '',
    "detailed_description" TEXT NOT NULL DEFAULT '',
    "estimated_production_time" VARCHAR(100) NOT NULL DEFAULT '1-3 weeks',
    "finish_options" VARCHAR(255) NOT NULL DEFAULT '',
    "metal_materials" VARCHAR(255) NOT NULL DEFAULT '',
    "product_type" VARCHAR(100) NOT NULL DEFAULT '',
    "service_id" UUID,
    "service_category" VARCHAR(50) NOT NULL DEFAULT 'METAL_WORKS',
    "short_description" VARCHAR(350) NOT NULL DEFAULT '',
    "slug" VARCHAR(220),
    "wood_materials" VARCHAR(255) NOT NULL DEFAULT '',
    "subcategory" VARCHAR(100) NOT NULL DEFAULT '',
    "description_am" TEXT NOT NULL DEFAULT '',
    "material_am" VARCHAR(200) NOT NULL DEFAULT '',
    "name_am" VARCHAR(200) NOT NULL DEFAULT '',
    "short_description_am" VARCHAR(350) NOT NULL DEFAULT '',
    "subcategory_am" VARCHAR(100) NOT NULL DEFAULT '',

    CONSTRAINT "products_product_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."products_productimage" (
    "id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "image" VARCHAR(500) NOT NULL,
    "is_primary" BOOLEAN NOT NULL DEFAULT false,
    "caption" VARCHAR(150),
    "product_id" UUID NOT NULL,

    CONSTRAINT "products_productimage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."projects_project" (
    "id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "title" VARCHAR(200) NOT NULL,
    "slug" VARCHAR(220) NOT NULL,
    "category" VARCHAR(30) NOT NULL DEFAULT 'CUSTOM',
    "description" TEXT NOT NULL,
    "client_type" VARCHAR(30) NOT NULL DEFAULT 'RESIDENTIAL',
    "materials_used" VARCHAR(255) NOT NULL,
    "completion_date" DATE,
    "is_featured" BOOLEAN NOT NULL DEFAULT false,
    "is_published" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "projects_project_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."projects_projectimage" (
    "id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "image" VARCHAR(500) NOT NULL,
    "image_type" VARCHAR(20) NOT NULL DEFAULT 'REGULAR',
    "caption" VARCHAR(150),
    "project_id" UUID NOT NULL,

    CONSTRAINT "projects_projectimage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."quotations_quote" (
    "id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "quote_number" VARCHAR(50) NOT NULL,
    "project_title" VARCHAR(200) NOT NULL,
    "service_type" VARCHAR(100) NOT NULL,
    "description" TEXT NOT NULL,
    "material_preference" VARCHAR(200),
    "width_cm" DECIMAL(8,2),
    "height_cm" DECIMAL(8,2),
    "length_cm" DECIMAL(8,2),
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "preferred_completion_date" DATE,
    "installation_required" BOOLEAN NOT NULL DEFAULT false,
    "delivery_required" BOOLEAN NOT NULL DEFAULT true,
    "delivery_address" VARCHAR(255),
    "status" VARCHAR(30) NOT NULL DEFAULT 'SUBMITTED',
    "materials_cost" DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    "labor_cost" DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    "transportation_cost" DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    "installation_cost" DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    "additional_charges" DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    "discount" DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    "subtotal" DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    "total_amount" DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    "expiration_date" DATE,
    "workshop_notes" TEXT,
    "customer_notes" TEXT,
    "customer_id" UUID,
    "calculated_volume_m3" DECIMAL(10,4),
    "customer_email" VARCHAR(254) NOT NULL DEFAULT '',
    "customer_name" VARCHAR(200) NOT NULL DEFAULT '',
    "customer_phone" VARCHAR(50) NOT NULL DEFAULT '',
    "estimated_baseline_amount" DECIMAL(12,2),
    "product_id" UUID,
    "product_category" VARCHAR(100) NOT NULL DEFAULT '',
    "product_code" VARCHAR(100) NOT NULL DEFAULT '',
    "product_image_url" VARCHAR(500) NOT NULL DEFAULT '',
    "product_name" VARCHAR(200) NOT NULL DEFAULT '',
    "site_location" VARCHAR(255) NOT NULL DEFAULT '',
    "telegram_chat_id" VARCHAR(50) NOT NULL DEFAULT '',
    "telegram_last_notified_status" VARCHAR(50) NOT NULL DEFAULT '',
    "telegram_link_token" VARCHAR(64) NOT NULL DEFAULT '',
    "telegram_linked_at" TIMESTAMPTZ(6),
    "telegram_token_expires_at" TIMESTAMPTZ(6),

    CONSTRAINT "quotations_quote_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."quotations_quoteattachment" (
    "id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "file" VARCHAR(500) NOT NULL,
    "file_name" VARCHAR(255) NOT NULL,
    "quote_id" UUID NOT NULL,

    CONSTRAINT "quotations_quoteattachment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."quotations_quoteitem" (
    "id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "description" VARCHAR(255) NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "unit_cost" DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    "total_cost" DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    "quote_id" UUID NOT NULL,

    CONSTRAINT "quotations_quoteitem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."quotations_telegramorderlink" (
    "id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "token" VARCHAR(64) NOT NULL,
    "is_used" BOOLEAN NOT NULL DEFAULT false,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "telegram_user_id" VARCHAR(50) NOT NULL DEFAULT '',
    "telegram_username" VARCHAR(100) NOT NULL DEFAULT '',
    "telegram_first_name" VARCHAR(100) NOT NULL DEFAULT '',
    "linked_at" TIMESTAMPTZ(6),
    "order_id" UUID,
    "quote_id" UUID,

    CONSTRAINT "quotations_telegramorderlink_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."services_service" (
    "id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "title" VARCHAR(200) NOT NULL,
    "slug" VARCHAR(220) NOT NULL,
    "short_description" VARCHAR(300) NOT NULL,
    "full_description" TEXT NOT NULL,
    "starting_price" DECIMAL(12,2),
    "price_unit" VARCHAR(50) NOT NULL DEFAULT 'per project',
    "turnaround_time" VARCHAR(100) NOT NULL DEFAULT '1-2 weeks',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "image" VARCHAR(500),
    "category_id" UUID NOT NULL,
    "applications" JSONB NOT NULL DEFAULT '[]',
    "benefits" JSONB NOT NULL DEFAULT '[]',
    "customization_info" TEXT NOT NULL DEFAULT '',
    "materials" JSONB NOT NULL DEFAULT '[]',
    "offerings" JSONB NOT NULL DEFAULT '[]',
    "process_steps" JSONB NOT NULL DEFAULT '[]',
    "tagline" VARCHAR(255) NOT NULL DEFAULT '',
    "full_description_am" TEXT NOT NULL DEFAULT '',
    "short_description_am" VARCHAR(300) NOT NULL DEFAULT '',
    "tagline_am" VARCHAR(255) NOT NULL DEFAULT '',
    "title_am" VARCHAR(200) NOT NULL DEFAULT '',

    CONSTRAINT "services_service_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."services_servicecategory" (
    "id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "name" VARCHAR(100) NOT NULL,
    "slug" VARCHAR(120) NOT NULL,
    "description" TEXT,
    "name_am" VARCHAR(100) NOT NULL DEFAULT '',

    CONSTRAINT "services_servicecategory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."services_serviceimage" (
    "id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "image" VARCHAR(500) NOT NULL,
    "caption" VARCHAR(200),
    "order" INTEGER NOT NULL DEFAULT 0,
    "is_primary" BOOLEAN NOT NULL DEFAULT false,
    "service_id" UUID NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',

    CONSTRAINT "services_serviceimage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."site_images" (
    "id" UUID NOT NULL,
    "key" VARCHAR(300) NOT NULL,
    "url" VARCHAR(500) NOT NULL,
    "alt" VARCHAR(255) NOT NULL DEFAULT '',
    "kind" VARCHAR(40) NOT NULL DEFAULT '',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "site_images_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."suppliers_supplier" (
    "id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "name" VARCHAR(200) NOT NULL,
    "contact_person" VARCHAR(150),
    "phone" VARCHAR(50) NOT NULL,
    "email" VARCHAR(254),
    "address" VARCHAR(255) NOT NULL DEFAULT 'Addis Ababa',
    "materials_supplied" VARCHAR(255) NOT NULL,
    "notes" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "suppliers_supplier_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "accounts_customerprofile_user_id_key" ON "public"."accounts_customerprofile"("user_id" ASC);

-- CreateIndex
CREATE UNIQUE INDEX "accounts_employeeprofile_user_id_key" ON "public"."accounts_employeeprofile"("user_id" ASC);

-- CreateIndex
CREATE UNIQUE INDEX "accounts_user_email_key" ON "public"."accounts_user"("email" ASC);

-- CreateIndex
CREATE UNIQUE INDEX "accounts_user_phone_number_key" ON "public"."accounts_user"("phone_number" ASC);

-- CreateIndex
CREATE INDEX "accounts_user_role_57e97df0" ON "public"."accounts_user"("role" ASC);

-- CreateIndex
CREATE INDEX "accounts_user_role_57e97df0_like" ON "public"."accounts_user"("role" ASC);

-- CreateIndex
CREATE UNIQUE INDEX "bot_staff_telegram_id_key" ON "public"."bot_staff"("telegram_id" ASC);

-- CreateIndex
CREATE INDEX "core_auditlog_user_id_idx" ON "public"."core_auditlog"("user_id" ASC);

-- CreateIndex
CREATE INDEX "inventory_inventorytransaction_material_id_idx" ON "public"."inventory_inventorytransaction"("material_id" ASC);

-- CreateIndex
CREATE INDEX "inventory_inventorytransaction_performed_by_id_idx" ON "public"."inventory_inventorytransaction"("performed_by_id" ASC);

-- CreateIndex
CREATE UNIQUE INDEX "inventory_material_sku_key" ON "public"."inventory_material"("sku" ASC);

-- CreateIndex
CREATE INDEX "inventory_material_supplier_id_idx" ON "public"."inventory_material"("supplier_id" ASC);

-- CreateIndex
CREATE INDEX "messaging_conversation_customer_id_idx" ON "public"."messaging_conversation"("customer_id" ASC);

-- CreateIndex
CREATE INDEX "messaging_conversation_order_id_idx" ON "public"."messaging_conversation"("order_id" ASC);

-- CreateIndex
CREATE INDEX "messaging_conversation_quotation_id_idx" ON "public"."messaging_conversation"("quotation_id" ASC);

-- CreateIndex
CREATE INDEX "messaging_message_conversation_id_idx" ON "public"."messaging_message"("conversation_id" ASC);

-- CreateIndex
CREATE INDEX "messaging_message_sender_id_idx" ON "public"."messaging_message"("sender_id" ASC);

-- CreateIndex
CREATE INDEX "notifications_notification_user_id_idx" ON "public"."notifications_notification"("user_id" ASC);

-- CreateIndex
CREATE INDEX "orders_order_customer_id_idx" ON "public"."orders_order"("customer_id" ASC);

-- CreateIndex
CREATE UNIQUE INDEX "orders_order_order_number_key" ON "public"."orders_order"("order_number" ASC);

-- CreateIndex
CREATE UNIQUE INDEX "orders_order_quote_id_key" ON "public"."orders_order"("quote_id" ASC);

-- CreateIndex
CREATE INDEX "orders_order_status_445594e5" ON "public"."orders_order"("status" ASC);

-- CreateIndex
CREATE INDEX "orders_order_status_445594e5_like" ON "public"."orders_order"("status" ASC);

-- CreateIndex
CREATE INDEX "orders_order_telegram_chat_id_569e587a" ON "public"."orders_order"("telegram_chat_id" ASC);

-- CreateIndex
CREATE INDEX "orders_order_telegram_chat_id_569e587a_like" ON "public"."orders_order"("telegram_chat_id" ASC);

-- CreateIndex
CREATE INDEX "orders_orderitem_order_id_idx" ON "public"."orders_orderitem"("order_id" ASC);

-- CreateIndex
CREATE INDEX "orders_orderitem_product_id_idx" ON "public"."orders_orderitem"("product_id" ASC);

-- CreateIndex
CREATE UNIQUE INDEX "production_productionjob_job_code_key" ON "public"."production_productionjob"("job_code" ASC);

-- CreateIndex
CREATE UNIQUE INDEX "production_productionjob_order_id_key" ON "public"."production_productionjob"("order_id" ASC);

-- CreateIndex
CREATE INDEX "production_productionjob_stage_f0d39a1a" ON "public"."production_productionjob"("stage" ASC);

-- CreateIndex
CREATE INDEX "production_productionjob_stage_f0d39a1a_like" ON "public"."production_productionjob"("stage" ASC);

-- CreateIndex
CREATE INDEX "production_productionjob_supervisor_id_idx" ON "public"."production_productionjob"("supervisor_id" ASC);

-- CreateIndex
CREATE INDEX "production_productionlog_job_id_idx" ON "public"."production_productionlog"("job_id" ASC);

-- CreateIndex
CREATE INDEX "production_productionlog_updated_by_id_idx" ON "public"."production_productionlog"("updated_by_id" ASC);

-- CreateIndex
CREATE INDEX "production_productiontask_assigned_to_id_idx" ON "public"."production_productiontask"("assigned_to_id" ASC);

-- CreateIndex
CREATE INDEX "production_productiontask_job_id_idx" ON "public"."production_productiontask"("job_id" ASC);

-- CreateIndex
CREATE UNIQUE INDEX "products_category_name_key" ON "public"."products_category"("name" ASC);

-- CreateIndex
CREATE UNIQUE INDEX "products_category_slug_key" ON "public"."products_category"("slug" ASC);

-- CreateIndex
CREATE INDEX "products_product_category_id_idx" ON "public"."products_product"("category_id" ASC);

-- CreateIndex
CREATE INDEX "products_product_service_category_7ae7ae4d" ON "public"."products_product"("service_category" ASC);

-- CreateIndex
CREATE INDEX "products_product_service_category_7ae7ae4d_like" ON "public"."products_product"("service_category" ASC);

-- CreateIndex
CREATE INDEX "products_product_service_id_idx" ON "public"."products_product"("service_id" ASC);

-- CreateIndex
CREATE UNIQUE INDEX "products_product_sku_key" ON "public"."products_product"("sku" ASC);

-- CreateIndex
CREATE INDEX "products_product_slug_70d3148d" ON "public"."products_product"("slug" ASC);

-- CreateIndex
CREATE INDEX "products_product_slug_70d3148d_like" ON "public"."products_product"("slug" ASC);

-- CreateIndex
CREATE INDEX "products_product_subcategory_26a39ca2" ON "public"."products_product"("subcategory" ASC);

-- CreateIndex
CREATE INDEX "products_product_subcategory_26a39ca2_like" ON "public"."products_product"("subcategory" ASC);

-- CreateIndex
CREATE INDEX "products_productimage_product_id_idx" ON "public"."products_productimage"("product_id" ASC);

-- CreateIndex
CREATE UNIQUE INDEX "projects_project_slug_key" ON "public"."projects_project"("slug" ASC);

-- CreateIndex
CREATE INDEX "projects_projectimage_project_id_idx" ON "public"."projects_projectimage"("project_id" ASC);

-- CreateIndex
CREATE INDEX "quotations_quote_customer_id_idx" ON "public"."quotations_quote"("customer_id" ASC);

-- CreateIndex
CREATE INDEX "quotations_quote_product_id_idx" ON "public"."quotations_quote"("product_id" ASC);

-- CreateIndex
CREATE UNIQUE INDEX "quotations_quote_quote_number_key" ON "public"."quotations_quote"("quote_number" ASC);

-- CreateIndex
CREATE INDEX "quotations_quote_status_a7cfff82" ON "public"."quotations_quote"("status" ASC);

-- CreateIndex
CREATE INDEX "quotations_quote_status_a7cfff82_like" ON "public"."quotations_quote"("status" ASC);

-- CreateIndex
CREATE INDEX "quotations_quote_telegram_chat_id_b8f7614e" ON "public"."quotations_quote"("telegram_chat_id" ASC);

-- CreateIndex
CREATE INDEX "quotations_quote_telegram_chat_id_b8f7614e_like" ON "public"."quotations_quote"("telegram_chat_id" ASC);

-- CreateIndex
CREATE INDEX "quotations_quote_telegram_link_token_058cc589" ON "public"."quotations_quote"("telegram_link_token" ASC);

-- CreateIndex
CREATE INDEX "quotations_quote_telegram_link_token_058cc589_like" ON "public"."quotations_quote"("telegram_link_token" ASC);

-- CreateIndex
CREATE INDEX "quotations_quoteattachment_quote_id_idx" ON "public"."quotations_quoteattachment"("quote_id" ASC);

-- CreateIndex
CREATE INDEX "quotations_quoteitem_quote_id_idx" ON "public"."quotations_quoteitem"("quote_id" ASC);

-- CreateIndex
CREATE INDEX "quotations_telegramorderlink_order_id_idx" ON "public"."quotations_telegramorderlink"("order_id" ASC);

-- CreateIndex
CREATE INDEX "quotations_telegramorderlink_quote_id_idx" ON "public"."quotations_telegramorderlink"("quote_id" ASC);

-- CreateIndex
CREATE INDEX "quotations_telegramorderlink_telegram_user_id_421f5db1" ON "public"."quotations_telegramorderlink"("telegram_user_id" ASC);

-- CreateIndex
CREATE INDEX "quotations_telegramorderlink_telegram_user_id_421f5db1_like" ON "public"."quotations_telegramorderlink"("telegram_user_id" ASC);

-- CreateIndex
CREATE UNIQUE INDEX "quotations_telegramorderlink_token_key" ON "public"."quotations_telegramorderlink"("token" ASC);

-- CreateIndex
CREATE INDEX "services_service_category_id_idx" ON "public"."services_service"("category_id" ASC);

-- CreateIndex
CREATE UNIQUE INDEX "services_service_slug_key" ON "public"."services_service"("slug" ASC);

-- CreateIndex
CREATE UNIQUE INDEX "services_servicecategory_name_key" ON "public"."services_servicecategory"("name" ASC);

-- CreateIndex
CREATE UNIQUE INDEX "services_servicecategory_slug_key" ON "public"."services_servicecategory"("slug" ASC);

-- CreateIndex
CREATE INDEX "services_serviceimage_service_id_idx" ON "public"."services_serviceimage"("service_id" ASC);

-- CreateIndex
CREATE UNIQUE INDEX "site_images_key_key" ON "public"."site_images"("key" ASC);

-- CreateIndex
CREATE INDEX "site_images_kind_idx" ON "public"."site_images"("kind" ASC);

-- AddForeignKey
ALTER TABLE "public"."accounts_customerprofile" ADD CONSTRAINT "accounts_customerprofile_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."accounts_user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."accounts_employeeprofile" ADD CONSTRAINT "accounts_employeeprofile_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."accounts_user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."core_auditlog" ADD CONSTRAINT "core_auditlog_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."accounts_user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."inventory_inventorytransaction" ADD CONSTRAINT "inventory_inventorytransaction_material_id_fkey" FOREIGN KEY ("material_id") REFERENCES "public"."inventory_material"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."inventory_inventorytransaction" ADD CONSTRAINT "inventory_inventorytransaction_performed_by_id_fkey" FOREIGN KEY ("performed_by_id") REFERENCES "public"."accounts_user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."inventory_material" ADD CONSTRAINT "inventory_material_supplier_id_fkey" FOREIGN KEY ("supplier_id") REFERENCES "public"."suppliers_supplier"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."messaging_conversation" ADD CONSTRAINT "messaging_conversation_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "public"."accounts_user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."messaging_conversation" ADD CONSTRAINT "messaging_conversation_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "public"."orders_order"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."messaging_conversation" ADD CONSTRAINT "messaging_conversation_quotation_id_fkey" FOREIGN KEY ("quotation_id") REFERENCES "public"."quotations_quote"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."messaging_message" ADD CONSTRAINT "messaging_message_conversation_id_fkey" FOREIGN KEY ("conversation_id") REFERENCES "public"."messaging_conversation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."messaging_message" ADD CONSTRAINT "messaging_message_sender_id_fkey" FOREIGN KEY ("sender_id") REFERENCES "public"."accounts_user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."notifications_notification" ADD CONSTRAINT "notifications_notification_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."accounts_user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."orders_order" ADD CONSTRAINT "orders_order_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "public"."accounts_user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."orders_order" ADD CONSTRAINT "orders_order_quote_id_fkey" FOREIGN KEY ("quote_id") REFERENCES "public"."quotations_quote"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."orders_orderitem" ADD CONSTRAINT "orders_orderitem_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "public"."orders_order"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."orders_orderitem" ADD CONSTRAINT "orders_orderitem_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "public"."products_product"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."production_productionjob" ADD CONSTRAINT "production_productionjob_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "public"."orders_order"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."production_productionjob" ADD CONSTRAINT "production_productionjob_supervisor_id_fkey" FOREIGN KEY ("supervisor_id") REFERENCES "public"."accounts_user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."production_productionlog" ADD CONSTRAINT "production_productionlog_job_id_fkey" FOREIGN KEY ("job_id") REFERENCES "public"."production_productionjob"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."production_productionlog" ADD CONSTRAINT "production_productionlog_updated_by_id_fkey" FOREIGN KEY ("updated_by_id") REFERENCES "public"."accounts_user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."production_productiontask" ADD CONSTRAINT "production_productiontask_assigned_to_id_fkey" FOREIGN KEY ("assigned_to_id") REFERENCES "public"."accounts_user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."production_productiontask" ADD CONSTRAINT "production_productiontask_job_id_fkey" FOREIGN KEY ("job_id") REFERENCES "public"."production_productionjob"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."products_product" ADD CONSTRAINT "products_product_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "public"."products_category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."products_product" ADD CONSTRAINT "products_product_service_id_fkey" FOREIGN KEY ("service_id") REFERENCES "public"."services_service"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."products_productimage" ADD CONSTRAINT "products_productimage_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "public"."products_product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."projects_projectimage" ADD CONSTRAINT "projects_projectimage_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "public"."projects_project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."quotations_quote" ADD CONSTRAINT "quotations_quote_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "public"."accounts_user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."quotations_quote" ADD CONSTRAINT "quotations_quote_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "public"."products_product"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."quotations_quoteattachment" ADD CONSTRAINT "quotations_quoteattachment_quote_id_fkey" FOREIGN KEY ("quote_id") REFERENCES "public"."quotations_quote"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."quotations_quoteitem" ADD CONSTRAINT "quotations_quoteitem_quote_id_fkey" FOREIGN KEY ("quote_id") REFERENCES "public"."quotations_quote"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."quotations_telegramorderlink" ADD CONSTRAINT "quotations_telegramorderlink_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "public"."orders_order"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."quotations_telegramorderlink" ADD CONSTRAINT "quotations_telegramorderlink_quote_id_fkey" FOREIGN KEY ("quote_id") REFERENCES "public"."quotations_quote"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."services_service" ADD CONSTRAINT "services_service_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "public"."services_servicecategory"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."services_serviceimage" ADD CONSTRAINT "services_serviceimage_service_id_fkey" FOREIGN KEY ("service_id") REFERENCES "public"."services_service"("id") ON DELETE CASCADE ON UPDATE CASCADE;

