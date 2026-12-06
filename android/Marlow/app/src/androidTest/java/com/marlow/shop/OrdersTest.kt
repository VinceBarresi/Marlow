package com.marlow.shop

import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.test.ext.junit.runners.AndroidJUnit4
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class OrdersTest {
  @get:Rule val compose = createAndroidComposeRule<MainActivity>()

  private lateinit var app: MarlowRobot

  @Before
  fun setUp() {
    app = MarlowRobot(compose)
  }

  @Test
  fun showsOrdersOrTheEmptyState() {
    app.openShop()
    app.openTab("tab-orders")
    compose.waitUntil(15_000) {
      app.exists("orders-empty") || app.existsWithPrefix("order-")
    }
  }
}
