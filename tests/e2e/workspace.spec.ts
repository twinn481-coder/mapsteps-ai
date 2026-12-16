import { expect, test } from "@playwright/test";

test("workspace loads without pretending AI is configured", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Spatial analysis, from brief to map" })).toBeVisible();
  await expect(page.getByText("Sign in to load your projects")).toBeVisible();
  await expect(page.getByText(/API available|Service unavailable/)).toBeAttached();
});

test("new project form opens and validates empty input", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /New project/ }).first().click();
  await expect(page.getByRole("heading", { name: "Start with your assignment" })).toBeVisible();
  await page.getByRole("button", { name: /Create project/ }).last().click();
  await expect(page.getByText("Add an assignment title, description, or a file to create a project.")).toBeVisible();
});

test("public deployment with uploads disabled communicates the security boundary", async ({ page }) => {
  await page.route("**/api/health", (route) => route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ status: "ok", database: "connected", ai: "not_configured", vision: "not_configured", uploads: "disabled" }),
  }));
  await page.goto("/");
  await page.getByRole("button", { name: /New project/ }).first().click();
  await expect(page.getByRole("button", { name: "Uploads disabled" })).toBeDisabled();
  await expect(page.locator('.modal input[type="file"]')).toBeDisabled();
  await expect(page.getByText("File uploads are disabled on this deployment until malware scanning is configured.")).toBeVisible();
});

test("sign in modal is accessible from the account control", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "+" }).click();
  await expect(page.getByRole("heading", { name: "Welcome back" })).toBeVisible();
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("heading", { name: "Create your account" })).toBeVisible();
  await expect(page.getByPlaceholder("Your name")).toBeVisible();
});

test("software and knowledge reference pages disclose source scope", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("combobox",{name:"Interface language"}).selectOption("vi");
  await page.getByRole("button", { name: "Thư viện phần mềm" }).click();
  await expect(page.getByRole("heading", { name: "Thư viện phần mềm" })).toBeVisible();
  await expect(page.locator('a[href*="pro.arcgis.com"]')).toBeVisible();
  await page.getByRole("button", { name: "Cơ sở kiến thức" }).click();
  await expect(page.getByText(/Đăng nhập để quản lý cơ sở kiến thức riêng/)).toBeVisible();
  await page.getByRole("button", { name: "Lịch sử" }).click();
  await expect(page.getByRole("heading", { name: "Lịch sử" })).toBeVisible();
});

test("settings persist AI reply language and expose service readiness", async ({ page }) => {
  await page.goto("/");
  await page.locator(".sidebar-bottom .nav-item").first().click();
  await expect(page.getByRole("heading", { name: "Settings" })).toBeVisible();
  await page.getByRole("combobox",{name:"AI response language"}).selectOption("zh-TW");
  await page.getByRole("combobox",{name:"Interface language"}).last().selectOption("vi");
  await expect(page.locator(".service-status")).toContainText("Khóa AI trên máy chủ");
  await expect(page.locator(".service-status")).toContainText("Khóa AI của tài khoản");
  await expect(page.getByText("Phân tích, quy trình và trò chuyện do AI tạo sẽ dùng ngôn ngữ này.")).toBeVisible();
  await expect(page.getByRole("button",{name:/Xóa tài khoản và toàn bộ dữ liệu dự án/})).toHaveCount(0);
  await page.locator(".modal-actions .primary-button").click();
  await page.reload();
  await expect(page.getByRole("heading",{name:"Phân tích không gian, từ đề bài đến bản đồ"})).toBeVisible();
  await page.locator(".sidebar-bottom .nav-item").first().click();
  await expect(page.getByRole("combobox",{name:"AI response language"})).toHaveValue("zh-TW");
  await expect(page.getByRole("combobox",{name:"Interface language"}).last()).toHaveValue("vi");
});

test("password reset starts from sign-in and reset links open the new-password form", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "+" }).click();
  await page.getByRole("button", { name: "Forgot password?" }).click();
  await expect(page.getByRole("heading", { name: "Reset your password" })).toBeVisible();
  await page.goto("/reset-password?token=" + "a".repeat(48));
  await expect(page.getByRole("heading", { name: "Choose a new password" })).toBeVisible();
  await expect(page.getByPlaceholder("At least 10 characters")).toBeVisible();
});

test("interface language switches between Vietnamese and Traditional Chinese and persists", async ({ page }) => {
  await page.goto("/");
  const language=page.getByRole("combobox",{name:"Interface language"});
  await language.selectOption("vi");
  await expect(page.getByRole("heading",{name:"Phân tích không gian, từ đề bài đến bản đồ"})).toBeVisible();
  await expect(page.getByRole("button",{name:"Dự án của tôi"})).toBeVisible();
  await page.getByRole("button",{name:"Lịch sử",exact:true}).click();
  await expect(page.getByRole("heading",{name:"Lịch sử"})).toBeVisible();
  await language.selectOption("zh-TW");
  await page.getByRole("button",{name:"歷史紀錄"}).click();
  await expect(page.getByRole("heading",{name:"歷史紀錄"})).toBeVisible();
  await page.getByRole("button",{name:"總覽"}).click();
  await expect(page.getByRole("heading",{name:"從作業到地圖的空間分析"})).toBeVisible();
  await page.reload();
  await expect(page.getByRole("combobox",{name:"Interface language"})).toHaveValue("zh-TW");
});

test("help center gives actionable setup and file-format guidance in selected language", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("combobox",{name:"Interface language"}).selectOption("vi");
  await page.locator(".sidebar-bottom .nav-item").nth(1).click();
  await expect(page.getByRole("heading",{name:"Trợ giúp"})).toBeVisible();
  await expect(page.locator(".help-modal").getByText(/nhà cung cấp AI/)).toBeVisible();
  await expect(page.getByText(/PDF, DOC, DOCX và TXT/)).toBeVisible();
});
