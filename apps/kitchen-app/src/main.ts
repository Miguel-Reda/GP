import { bootstrapApplication } from '@angular/platform-browser';
import { PreloadAllModules, RouteReuseStrategy, provideRouter, withPreloading } from '@angular/router';
import { provideAnimations } from '@angular/platform-browser/animations';
import { IonicRouteStrategy, provideIonicAngular } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  addOutline,
  callOutline,
  chevronBackOutline,
  closeOutline,
  locationOutline,
  locateOutline,
  personOutline,
  receiptOutline,
  restaurantOutline,
  searchOutline,
} from 'ionicons/icons';
import { AppComponent } from './app/app.component';
import { routes } from './app/app.routes';

addIcons({
  'add-outline': addOutline,
  'call-outline': callOutline,
  'chevron-back-outline': chevronBackOutline,
  'close-outline': closeOutline,
  'location-outline': locationOutline,
  'locate-outline': locateOutline,
  'person-outline': personOutline,
  'receipt-outline': receiptOutline,
  'restaurant-outline': restaurantOutline,
  'search-outline': searchOutline,
});

bootstrapApplication(AppComponent, {
  providers: [
    { provide: RouteReuseStrategy, useClass: IonicRouteStrategy },
    provideIonicAngular({ animated: false }),
    provideAnimations(),
    provideRouter(routes, withPreloading(PreloadAllModules)),
  ],
});
