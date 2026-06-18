import { bootstrapApplication } from '@angular/platform-browser';
import { RouteReuseStrategy, provideRouter, withPreloading, PreloadAllModules } from '@angular/router';
import { IonicRouteStrategy, provideIonicAngular } from '@ionic/angular/standalone';
import { provideAnimations } from '@angular/platform-browser/animations';
import { addIcons } from 'ionicons';
import {
  addOutline,
  cartOutline,
  chevronBackOutline,
  closeOutline,
  heart,
  heartOutline,
  home,
  homeOutline,
  informationOutline,
  locateOutline,
  location,
  locationOutline,
  person,
  personOutline,
  receipt,
  receiptOutline,
  search,
  searchOutline,
  star,
  starOutline,
} from 'ionicons/icons';

import { routes } from './app/app.routes';
import { AppComponent } from './app/app.component';

addIcons({
  'add-outline': addOutline,
  'cart-outline': cartOutline,
  'chevron-back-outline': chevronBackOutline,
  'close-outline': closeOutline,
  heart,
  'heart-outline': heartOutline,
  home,
  'home-outline': homeOutline,
  'information-outline': informationOutline,
  'locate-outline': locateOutline,
  location,
  'location-outline': locationOutline,
  person,
  'person-outline': personOutline,
  receipt,
  'receipt-outline': receiptOutline,
  search,
  'search-outline': searchOutline,
  star,
  'star-outline': starOutline,
});

bootstrapApplication(AppComponent, {
  providers: [
    { provide: RouteReuseStrategy, useClass: IonicRouteStrategy },
    provideIonicAngular({ animated: false }),
    provideAnimations(),
    provideRouter(routes, withPreloading(PreloadAllModules)),
  ],
});
