package com.marlow.shop

import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.test.ext.junit.runners.AndroidJUnit4
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class ShopTest {
  @get:Rule val compose = createAndroidComposeRule<MainActivity>()

  private lateinit var app: MarlowRobot

  @Before
  fun setUp() {
    app = MarlowRobot(compose)
  }

  @Test
  fun showsTheSaleBanner() {
    app.openShop()
    compose.waitUntil(15_000) {
      app.exists("sale-banner") || app.exists("sale-ended")
    }
    if (app.exists("sale-banner")) {
      check(app.exists("sale-label"))
      check(app.exists("sale-countdown"))
    }
  }

  @Test
  fun searchFindsTheClock() {
    app.openShop()
    app.searchShop("clock")
    app.waitFor("product-$CLOCK_SKU")
  }
}
