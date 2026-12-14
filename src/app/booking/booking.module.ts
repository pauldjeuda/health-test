import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular';
import { BookingPageRoutingModule } from './booking-routing.module';
import { BookingPage } from './booking.page';
@NgModule({ imports: [CommonModule, IonicModule, BookingPageRoutingModule], declarations: [BookingPage] })
export class BookingPageModule {}
