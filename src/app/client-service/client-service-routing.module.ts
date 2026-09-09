import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { ClientServicePage } from './client-service.page';

const routes: Routes = [{ path: '', component: ClientServicePage }];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class ClientServicePageRoutingModule {}
