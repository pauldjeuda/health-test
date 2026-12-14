import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { DeliveryControlPage } from './delivery-control.page';
const routes: Routes = [{ path: '', component: DeliveryControlPage }];
@NgModule({ imports: [RouterModule.forChild(routes)], exports: [RouterModule] })
export class DeliveryControlPageRoutingModule {}
