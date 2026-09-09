import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular';
import { ClientServicePageRoutingModule } from './client-service-routing.module';
import { ClientServicePage } from './client-service.page';

@NgModule({
  imports: [CommonModule, IonicModule, ClientServicePageRoutingModule],
  declarations: [ClientServicePage]
})
export class ClientServicePageModule {}
