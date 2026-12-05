import {test,expect} from '@playwright/test';
test('auth navigation and branded recovery stay available without database',async({page})=>{
 await page.goto('/login');await page.getByRole('link',{name:'Forgot password?'}).click();await expect(page.getByRole('heading',{name:'Forgot your password?'})).toBeVisible();await page.getByRole('link',{name:'Already have a reset code?'}).click();await expect(page.getByRole('heading',{name:'Create a new password'})).toBeVisible();
});
test('protected role routes redirect without authenticated session',async({page})=>{
 for(const route of ['/account','/account/staff','/account/monitoring','/account/access-review','/account/governance','/account/booking-board','/account/requests','/account/shifts','/auth/mfa','/auth/access']){await page.goto(route);await expect(page).toHaveURL(/\/login/);}
});
test('registration links to branded verification without exposing setup',async({page})=>{await page.goto('/register');await page.getByRole('link',{name:'Already have a verification code?'}).click();await expect(page.getByRole('heading',{name:'Verify your email'})).toBeVisible();await expect(page.getByText('Email verification is not open yet.')).toBeVisible();});
