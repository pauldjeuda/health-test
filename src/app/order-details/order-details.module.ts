import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular';
import { OrderDetailsPageRoutingModule } from './order-details-routing.module';
import { OrderDetailsPage } from './order-details.page';
@NgModule({ imports: [CommonModule, IonicModule, OrderDetailsPageRoutingModule], declarations: [OrderDetailsPage] })
export class OrderDetailsPageModule {}
