package com.marlow.shop

import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.compose.ui.test.performClick
import androidx.test.ext.junit.runners.AndroidJUnit4
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class CartTest {
  @get:Rule val compose = createAndroidComposeRule<MainActivity>()

  private lateinit var app: MarlowRobot

  @Before
  fun setUp() {
    app = MarlowRobot(compose)
  }

  @Test
  fun addsTheClockToTheCart() {
    app.openShop()
    app.openClock()
    app.scrollTo("product-add").performClick()
    app.openTab("tab-cart")
    app.waitFor("cart-item-$CLOCK_SKU")
    app.waitFor("cart-subtotal")
  }

  @Test
  fun checkoutFormShowsTheShipToFields() {
    app.openShop()
    app.openTab("tab-cart")
    compose.waitUntil(15_000) {
      app.exists("cart-checkout") || app.exists("cart-empty")
    }
    if (!app.exists("cart-checkout")) {
      app.openTab("tab-shop")
      app.openClock()
      app.scrollTo("product-add").performClick()
      app.openTab("tab-cart")
    }
    app.scrollTo("cart-checkout").performClick()
    app.waitFor("checkout-name")
    app.scrollTo("gift-message")
  }
}
