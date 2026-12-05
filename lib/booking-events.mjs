// Only static labels and safe role-specific destinations; notification rows carry no contact information.
export const bookingEventLabels=Object.freeze({
 "request_received": "Care request received. We will review availability.",
 "request_matching": "Care request is being matched.",
 "offer_ready": "A care quotation is ready. Review and accept if suitable.",
 "worker_offer": "New care offer. Review schedule and earnings.",
 "worker_accepted": "Your caregiver accepted the offer. Final confirmation is pending.",
 "customer_accepted": "The customer accepted the quote. Final confirmation is pending.",
 "offer_ready_to_confirm": "Both parties accepted. Review and confirm the booking.",
 "booking_confirmed": "Your care visit is confirmed. View the booking details.",
 "care_started": "Care is in progress.",
 "care_completed": "Care completed. Review the visit.",
 "booking_cancelled": "The booking was cancelled. Review the current request.",
 "offer_released": "The offer is no longer available. Review the current status.",
 "staff_new_request": "A new care request needs review.",
 "staff_new_plan": "A new monthly care request needs review.",
 "monthly_request_received": "Monthly care request received. A quote will be reviewed.",
 "monthly_quote_ready": "Monthly care quote ready for review.",
 "monthly_quote_accepted": "Monthly care quote accepted. Review staffing and activation.",
 "monthly_activated": "Monthly care schedule created. Each visit needs confirmation.",
 "monthly_declined": "Monthly quote declined.",
 "monthly_cancelled": "Future monthly care cancelled.",
 "monthly_ended": "Monthly care period completed.",
 "care_incident": "A care visit needs incident review."
});
export function bookingEventLink(kind,role){
 const staff=['dispatcher','admin','super_admin'].includes(role);
 if(kind==='staff_new_request'||kind==='offer_ready_to_confirm')return staff?'/account/staff?section=bookings':null;
 if(kind==='staff_new_plan')return ['admin','super_admin'].includes(role)?'/account/subscriptions':null;
 if(kind.startsWith('monthly_'))return role==='family'||['admin','super_admin'].includes(role)?(kind==='monthly_request_received'&&role==='family'?'/account/plans':'/account/subscriptions'):null;
 if(kind==='request_received'||kind==='request_matching')return role==='family'?'/account/requests':null;
 if(Object.hasOwn(bookingEventLabels,kind)&&['family','caregiver'].includes(role))return '/account/bookings';
 return null;
}
