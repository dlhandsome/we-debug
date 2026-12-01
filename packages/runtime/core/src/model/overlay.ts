import BaseManage from './base';
import { IAnyObject, IOverlayConstructorOption } from '../types';

export class Overlay extends BaseManage {
  key: string;
  componentId: string;
  props: IAnyObject;

  constructor(opt: IOverlayConstructorOption) {
    super();
    this.key = opt.key;
    this.componentId = opt.componentId;
    this.props = opt.props || {};
  }

  get prefix() {
    return 'debug:overlay-' + this.id;
  }
}

export function createOverlay(opt: IOverlayConstructorOption) {
  return new Overlay(opt);
}
