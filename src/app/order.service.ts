import { Injectable } from '@angular/core';
import { AngularFirestore } from '@angular/fire/compat/firestore';
import firebase from 'firebase/compat/app';
import 'firebase/compat/firestore';

@Injectable({ providedIn: 'root' })
export class OrderService {
  constructor(private firestore: AngularFirestore) {}

  addOrder(order: any) { return this.firestore.collection('orders').add(order); }

  getOrder(orderId: string) {
    return this.firestore.collection('orders').doc(orderId).valueChanges({ idField: 'id' });
  }

  getOrdersForUser(uid: string) {
    return this.firestore.collection('orders', ref => ref.where('uid', '==', uid)).valueChanges({ idField: 'id' });
  }

  getAllOrders() { return this.firestore.collection('orders').valueChanges({ idField: 'id' }); }

  updateStatus(orderId: string, status: string, changedBy: string) {
    return this.firestore.collection('orders').doc(orderId).update({
      status,
      statusUpdatedAt: new Date().toISOString(),
      statusHistory: firebase.firestore.FieldValue.arrayUnion({ status, changedBy, changedAt: new Date().toISOString() })
    });
  }

  updateReportUrl(orderId: string, resultUrl: string, changedBy: string) {
    return this.firestore.collection('orders').doc(orderId).update({
      resultUrl,
      reportUpdatedAt: new Date().toISOString(),
      reportUpdatedBy: changedBy
    });
  }
}
