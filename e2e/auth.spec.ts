import {test,expect} from '@playwright/test';
import {protectedRoutes} from '../lib/coverage-inventory.mjs';
test('auth navigation and branded recovery stay available without database',async({page})=>{
 await page.goto('/login');await page.getByRole('link',{name:'Forgot password?'}).click();await expect(page.getByRole('heading',{name:'Forgot your password?'})).toBeVisible();await page.getByRole('link',{name:'Already have a reset code?'}).click();await expect(page.getByRole('heading',{name:'Create a new password'})).toBeVisible();
});
test('every protected account route redirects without authenticated session',async({page})=>{
 test.setTimeout(90000);
 for(const route of [...protectedRoutes,'/auth/mfa','/auth/access']){await page.goto(route);await expect(page).toHaveURL(/\/login/);}
});
test('registration links to branded verification without exposing setup',async({page})=>{await page.goto('/register');await page.getByRole('link',{name:'Already have a verification code?'}).click();await expect(page.getByRole('heading',{name:'Verify your email'})).toBeVisible();await expect(page.getByText('Email verification is not open yet.')).toBeVisible();});

test('customer and professional registration are discoverable from the public footer and preserve intent',async({page})=>{await page.goto('/');const footer=page.locator('footer');await footer.getByRole('link',{name:'Register as a professional'}).click();await expect(page.getByRole('heading',{level:1})).toHaveText(/care professional/i);await page.getByRole('link',{name:'Already have a verification code?'}).click();await expect(page).toHaveURL(/next=%2Faccount%2Fapply/);await page.goto('/');await page.locator('footer').getByRole('link',{name:'Create customer account'}).click();await expect(page.getByRole('navigation',{name:'Registration type'}).getByRole('link',{name:'Customer / family'})).toHaveAttribute('aria-current','page');await page.goto('/');await page.locator('footer').getByRole('link',{name:'Privacy & data use'}).click();await expect(page.getByRole('heading',{level:1})).toHaveText('Privacy & data use');});

test('both registration choices remain visible and accessible on small screens',async({page})=>{await page.goto('/register');const choices=page.getByRole('navigation',{name:'Registration type'});await expect(choices.getByRole('link',{name:'Customer / family'})).toBeVisible();await expect(choices.getByRole('link',{name:'Care professional'})).toBeVisible();await choices.getByRole('link',{name:'Care professional'}).click();await expect(page.getByRole('heading',{level:1})).toHaveText(/care professional/i);await choices.getByRole('link',{name:'Customer / family'}).click();await expect(choices.getByRole('link',{name:'Customer / family'})).toHaveAttribute('aria-current','page');});
