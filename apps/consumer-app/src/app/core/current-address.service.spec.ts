import { CurrentAddressService } from './current-address.service';

describe('CurrentAddressService', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('defaults to the first saved address and persists it when nothing is selected', () => {
    const service = new CurrentAddressService();

    expect(
      service.resolveSelectedAddressId([
        { id: '11111111-1111-1111-1111-111111111111' },
        { id: '22222222-2222-2222-2222-222222222222' },
      ])
    ).toBe('11111111-1111-1111-1111-111111111111');
    expect(window.localStorage.getItem('khalty.consumer.current-address-id')).toBe(
      '11111111-1111-1111-1111-111111111111'
    );
  });

  it('keeps the saved selection when it still exists in the current address list', () => {
    window.localStorage.setItem('khalty.consumer.current-address-id', '22222222-2222-2222-2222-222222222222');
    const service = new CurrentAddressService();

    expect(
      service.resolveSelectedAddressId([
        { id: '11111111-1111-1111-1111-111111111111' },
        { id: '22222222-2222-2222-2222-222222222222' },
      ])
    ).toBe('22222222-2222-2222-2222-222222222222');
  });
});
