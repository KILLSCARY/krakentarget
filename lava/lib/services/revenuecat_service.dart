// RevenueCat integration — configure with your API keys
// https://www.revenuecat.com/docs/getting-started

import 'package:purchases_flutter/purchases_flutter.dart';

class RevenueCatService {
  static const String _iosApiKey =
      String.fromEnvironment('REVENUECAT_IOS_KEY');
  static const String _androidApiKey =
      String.fromEnvironment('REVENUECAT_ANDROID_KEY');

  static const String premiumMonthly = 'lava_premium_monthly';
  static const String premiumAnnual = 'lava_premium_annual';
  static const String boostProduct = 'lava_boost';
  static const String superLikePackage = 'lava_superlikes_5';

  Future<void> initialize(String userId) async {
    await Purchases.setLogLevel(LogLevel.debug);

    final config = PurchasesConfiguration(
      _iosApiKey.isNotEmpty ? _iosApiKey : _androidApiKey,
    )..appUserID = userId;

    await Purchases.configure(config);
  }

  Future<CustomerInfo> getCustomerInfo() async {
    return await Purchases.getCustomerInfo();
  }

  Future<bool> isPremium() async {
    final info = await getCustomerInfo();
    return info.entitlements.active.containsKey('premium');
  }

  Future<Offerings?> getOfferings() async {
    try {
      return await Purchases.getOfferings();
    } catch (_) {
      return null;
    }
  }

  Future<CustomerInfo?> purchasePackage(Package package) async {
    try {
      return await Purchases.purchasePackage(package);
    } on PurchasesErrorCode catch (_) {
      return null;
    }
  }

  Future<CustomerInfo> restorePurchases() async {
    return await Purchases.restorePurchases();
  }
}
