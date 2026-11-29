import {defineConfig,devices} from '@playwright/test';
export default defineConfig({
 testDir:'./e2e',workers:1,timeout:120000,
 use:{baseURL:'http://localhost:3217',trace:'retain-on-failure',screenshot:'only-on-failure'},
 projects:[{name:'chromium',use:{...devices['Desktop Chrome']}}],
 globalSetup:'./e2e/production-server.ts'
});
