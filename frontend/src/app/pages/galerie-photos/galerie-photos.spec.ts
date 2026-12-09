import { ComponentFixture, TestBed } from '@angular/core/testing';
import { GaleriePhotos } from './galerie-photos';

describe('GaleriePhotos', () => {
  let component: GaleriePhotos;
  let fixture: ComponentFixture<GaleriePhotos>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GaleriePhotos],
    }).compileComponents();

    fixture = TestBed.createComponent(GaleriePhotos);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
