import BaseManage from './base';
import { IAnyObject, IPanelViewConstructorOption } from '../types';

export class PanelView extends BaseManage {
  readonly isPanelView: boolean = true;
  key: string;
  componentId: string;
  title: string;
  props: IAnyObject;
  group = '';

  constructor(opt: IPanelViewConstructorOption) {
    super();
    this.key = opt.key;
    this.componentId = opt.componentId;
    this.title = opt.title;
    this.props = opt.props || {};
  }

  get prefix() {
    return 'debug:panelview-' + this.id;
  }
}

export function createPanelView(opt: IPanelViewConstructorOption) {
  return new PanelView(opt);
}
