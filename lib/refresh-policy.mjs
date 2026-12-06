export function refreshDelay(path,random=Math.random){const staff=path==='/account/staff'||path==='/account/booking-board';const min=staff?20000:45000,max=staff?35000:75000;return min+Math.floor(Math.max(0,Math.min(1,random()))*(max-min));}
export function canRefresh({visible,editing,pending,elapsed}){return visible&&!editing&&!pending&&elapsed>=10000;}
