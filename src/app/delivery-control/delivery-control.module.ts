import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonicModule } from '@ionic/angular';
import { DeliveryControlPageRoutingModule } from './delivery-control-routing.module';
import { DeliveryControlPage } from './delivery-control.page';
@NgModule({ imports: [CommonModule, FormsModule, IonicModule, DeliveryControlPageRoutingModule], declarations: [DeliveryControlPage] })
export class DeliveryControlPageModule {}
